use crate::models::GameProject;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};

static TMP_SEQ: AtomicU64 = AtomicU64::new(0);

pub struct TempDir(PathBuf);

impl TempDir {
    pub fn new() -> Result<Self, String> {
        let seq = TMP_SEQ.fetch_add(1, Ordering::Relaxed);
        let dir = std::env::temp_dir().join(format!("ut_patcher_{}_{}", std::process::id(), seq));
        fs::create_dir_all(&dir)
            .map_err(|e| format!("Impossible de créer le dossier temporaire : {}", e))?;
        Ok(Self(dir))
    }

    pub fn path(&self) -> &Path {
        &self.0
    }
}

impl Drop for TempDir {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.0);
    }
}

#[cfg(target_os = "windows")]
extern "C" {
    fn win_create_shortcut(
        lnk_path: *const std::os::raw::c_char,
        target_path: *const std::os::raw::c_char,
        work_dir: *const std::os::raw::c_char,
        icon_path: *const std::os::raw::c_char,
        desc: *const std::os::raw::c_char,
    ) -> std::os::raw::c_int;

    fn win_open_url(url: *const std::os::raw::c_char) -> std::os::raw::c_int;
}

pub fn open_url(url: &str) {
    #[cfg(target_os = "windows")]
    {
        if let Ok(c_url) = std::ffi::CString::new(url.as_bytes()) {
            unsafe {
                let _ = win_open_url(c_url.as_ptr());
            }
        }
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = std::process::Command::new("xdg-open").arg(url).spawn();
    }
}

pub fn pick_folder() -> Option<PathBuf> {
    #[cfg(target_os = "windows")]
    {
        return rfd::FileDialog::new()
            .set_title("Sélectionnez le dossier du jeu")
            .pick_folder();
    }
    #[cfg(not(target_os = "windows"))]
    {
        if let Ok(out) = std::process::Command::new("zenity")
            .args([
                "--file-selection",
                "--directory",
                "--title=Sélectionnez le dossier du jeu",
            ])
            .output()
        {
            if out.status.success() {
                let s = String::from_utf8_lossy(&out.stdout).trim().to_string();
                if !s.is_empty() {
                    return Some(PathBuf::from(s));
                }
            }
        }
        if let Ok(out) = std::process::Command::new("kdialog")
            .args(["--getexistingdirectory"])
            .output()
        {
            if out.status.success() {
                let s = String::from_utf8_lossy(&out.stdout).trim().to_string();
                if !s.is_empty() {
                    return Some(PathBuf::from(s));
                }
            }
        }
        None
    }
}

pub fn pick_zip_file() -> Option<PathBuf> {
    #[cfg(target_os = "windows")]
    {
        return rfd::FileDialog::new()
            .set_title("Sélectionnez l'archive ZIP du repack")
            .add_filter("Archive ZIP", &["zip"])
            .pick_file();
    }
    #[cfg(not(target_os = "windows"))]
    {
        if let Ok(out) = std::process::Command::new("zenity")
            .args([
                "--file-selection",
                "--file-filter=Archives ZIP | *.zip",
                "--title=Sélectionnez l'archive ZIP du repack",
            ])
            .output()
        {
            if out.status.success() {
                let s = String::from_utf8_lossy(&out.stdout).trim().to_string();
                if !s.is_empty() {
                    return Some(PathBuf::from(s));
                }
            }
        }
        None
    }
}

pub fn open_folder(path: &Path) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("explorer")
            .arg(path)
            .spawn()
            .map_err(|e| format!("Impossible d'ouvrir l'explorateur : {}", e))?;
        return Ok(());
    }
    #[cfg(not(target_os = "windows"))]
    {
        std::process::Command::new("xdg-open")
            .arg(path)
            .spawn()
            .map_err(|e| format!("Impossible d'ouvrir le dossier : {}", e))?;
        Ok(())
    }
}

pub fn resolve_game_exe(project: GameProject, game_dir: &Path) -> Option<PathBuf> {
    for candidate in project.exe_candidates() {
        let p = game_dir.join(candidate);
        if p.exists() {
            return Some(p);
        }
    }
    // Fallback: any .exe that isn't a known crash handler or uninstaller
    if let Ok(entries) = fs::read_dir(game_dir) {
        for entry in entries.flatten() {
            let p = entry.path();
            if p.extension().and_then(|s| s.to_str()).map(|s| s.eq_ignore_ascii_case("exe")).unwrap_or(false) {
                let name = p.file_name().unwrap_or_default().to_string_lossy().to_lowercase();
                if !name.contains("unins") && !name.contains("crash") && !name.contains("patcher") {
                    return Some(p);
                }
            }
        }
    }
    None
}

pub fn write_smart_runner_script(game_dir: &Path) {
    #[cfg(not(target_os = "windows"))]
    {
        use std::os::unix::fs::PermissionsExt;
        let script = r#"#!/bin/sh
DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$DIR" || exit 1
chmod +x "$DIR/runner" 2>/dev/null
for r in \
    "$HOME/.steam/debian-installation/ubuntu12_32/steam-runtime/run.sh" \
    "$HOME/.steam/steam/ubuntu12_32/steam-runtime/run.sh" \
    "$HOME/.local/share/Steam/ubuntu12_32/steam-runtime/run.sh" \
    "$HOME/.var/app/com.valvesoftware.Steam/.local/share/Steam/ubuntu12_32/steam-runtime/run.sh" \
    "$HOME/snap/steam/common/.local/share/Steam/ubuntu12_32/steam-runtime/run.sh"; do
    if [ -x "$r" ] && [ -x "$DIR/runner" ]; then
        exec "$r" "$DIR/runner"
    fi
done
if [ -x "$DIR/runner" ]; then
    LD_LIBRARY_PATH="$DIR/lib:$LD_LIBRARY_PATH" exec "$DIR/runner"
fi
"#;
        let run_sh = game_dir.join("run.sh");
        if fs::write(&run_sh, script).is_ok() {
            let _ = fs::set_permissions(&run_sh, fs::Permissions::from_mode(0o755));
        }
        let runner = game_dir.join("runner");
        if runner.exists() {
            let _ = fs::set_permissions(&runner, fs::Permissions::from_mode(0o755));
        }
    }
    #[cfg(target_os = "windows")]
    let _ = game_dir;
}

pub fn launch_game(project: GameProject, game_dir: &Path) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        if let Some(exe) = resolve_game_exe(project, game_dir) {
            std::process::Command::new(&exe)
                .current_dir(game_dir)
                .spawn()
                .map_err(|e| format!("Échec du lancement : {}", e))?;
            return Ok(());
        }
        return Err("Exécutable du jeu introuvable dans ce dossier.".to_string());
    }

    #[cfg(not(target_os = "windows"))]
    {
        let run_sh = game_dir.join("run.sh");
        if run_sh.exists() {
            std::process::Command::new(&run_sh)
                .current_dir(game_dir)
                .spawn()
                .map_err(|e| format!("Échec du lancement : {}", e))?;
            return Ok(());
        }
        let runner = game_dir.join("runner");
        if runner.exists() {
            std::process::Command::new(&runner)
                .current_dir(game_dir)
                .spawn()
                .map_err(|e| format!("Échec du lancement : {}", e))?;
            return Ok(());
        }
        if resolve_game_exe(project, game_dir).is_some() {
            let _ = open_folder(game_dir);
            return Ok(());
        }
        Err("Aucun lanceur exécutable trouvé dans ce dossier.".to_string())
    }
}

pub fn try_create_shortcut(project: GameProject, game_dir: &Path) -> Result<(), String> {
    let shortcut_name = match project {
        GameProject::Undertale => "Undertale FR",
        GameProject::UndertaleYellow => "Undertale Yellow FR",
        GameProject::RedAndYellow => "Undertale Red & Yellow FR",
    };

    #[cfg(target_os = "windows")]
    {
        use std::ffi::CString;
        let profile = std::env::var("USERPROFILE").map_err(|_| "USERPROFILE introuvable".to_string())?;
        let desktop_dir = ["Desktop", "Bureau"]
            .iter()
            .map(|d| PathBuf::from(&profile).join(d))
            .find(|p| p.exists())
            .unwrap_or_else(|| PathBuf::from(&profile).join("Desktop"));

        let lnk_path = desktop_dir.join(format!("{}.lnk", shortcut_name));
        let target_exe = resolve_game_exe(project, game_dir)
            .ok_or_else(|| "Exécutable introuvable pour le raccourci".to_string())?;

        let c_lnk = CString::new(lnk_path.to_string_lossy().as_bytes()).map_err(|_| "Chemin invalide")?;
        let c_target = CString::new(target_exe.to_string_lossy().as_bytes()).map_err(|_| "Cible invalide")?;
        let c_dir = CString::new(game_dir.to_string_lossy().as_bytes()).map_err(|_| "Dossier invalide")?;
        let c_desc = CString::new(project.short_desc()).unwrap_or_default();

        // Point the shortcut icon directly at the game's embedded PE icon (.exe, index 0)
        let rc = unsafe {
            win_create_shortcut(
                c_lnk.as_ptr(),
                c_target.as_ptr(),
                c_dir.as_ptr(),
                c_target.as_ptr(),
                c_desc.as_ptr(),
            )
        };
        if rc != 0 {
            return Err("Échec de création du raccourci Windows".to_string());
        }
        return Ok(());
    }

    #[cfg(not(target_os = "windows"))]
    {
        use std::os::unix::fs::PermissionsExt;
        let home = std::env::var("HOME").map_err(|_| "HOME introuvable".to_string())?;
        let home_p = PathBuf::from(&home);

        // Préserver strictement l'icône d'origine du jeu sans jamais la remplacer
        let icon_line = resolve_native_game_icon(project, game_dir, &home_p)
            .map(|ic| format!("Icon={}\n", ic))
            .unwrap_or_default();

        let exec_cmd = if game_dir.join("run.sh").exists() {
            format!("\"{}\"", game_dir.join("run.sh").display())
        } else {
            format!("\"{}\"", game_dir.join("runner").display())
        };

        let desktop_entry = format!(
            "[Desktop Entry]\nType=Application\nName={}\nComment={}\nExec={}\nPath={}\n{}Categories=Game;\nTerminal=false\n",
            shortcut_name,
            project.short_desc(),
            exec_cmd,
            game_dir.display(),
            icon_line
        );

        let apps_dir = home_p.join(".local/share/applications");
        let _ = fs::create_dir_all(&apps_dir);
        let app_desktop = apps_dir.join(format!("{}.desktop", project.api_key()));
        let _ = fs::write(&app_desktop, &desktop_entry);

        for dir_name in ["Bureau", "Desktop"] {
            let desktop_dir = home_p.join(dir_name);
            if desktop_dir.is_dir() {
                let dfile = desktop_dir.join(format!("{}.desktop", shortcut_name));
                if fs::write(&dfile, &desktop_entry).is_ok() {
                    let _ = fs::set_permissions(&dfile, fs::Permissions::from_mode(0o755));
                }
            }
        }
        Ok(())
    }
}

#[cfg(not(target_os = "windows"))]
fn resolve_native_game_icon(project: GameProject, game_dir: &Path, home_p: &Path) -> Option<String> {
    let candidates = [
        game_dir.join("assets/icon.png"),
        game_dir.join("icon.png"),
        game_dir.join("assets/game.png"),
        game_dir.join("icon.ico"),
    ];
    if let Some(found) = candidates.into_iter().find(|p| p.exists()) {
        return Some(found.display().to_string());
    }
    if project == GameProject::Undertale {
        for rel in [
            ".local/share/icons/hicolor/256x256/apps/steam_icon_391540.png",
            ".local/share/icons/hicolor/64x64/apps/steam_icon_391540.png",
            ".local/share/icons/hicolor/32x32/apps/steam_icon_391540.png",
        ] {
            if home_p.join(rel).exists() {
                return Some("steam_icon_391540".to_string());
            }
        }
    }
    None
}
