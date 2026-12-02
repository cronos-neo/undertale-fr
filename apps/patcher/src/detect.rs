use crate::models::{
    GameProject, LocalFrMarker, VersionResponse, LATEST_RY_HASHES, LATEST_UTY_HASHES,
};
use sha2::{Digest, Sha256};
use std::collections::HashMap;
use std::fs;
use std::io::Read;
use std::path::{Path, PathBuf};

pub fn calculate_file_sha256(path: &Path) -> Option<String> {
    let mut file = fs::File::open(path).ok()?;
    let mut hasher = Sha256::new();
    let mut buf = [0u8; 65536];
    loop {
        let n = file.read(&mut buf).ok()?;
        if n == 0 {
            break;
        }
        hasher.update(&buf[..n]);
    }
    Some(format!("{:x}", hasher.finalize()))
}

pub fn get_default_install_dir(project: GameProject) -> PathBuf {
    #[cfg(target_os = "windows")]
    {
        if let Ok(local) = std::env::var("LOCALAPPDATA") {
            return PathBuf::from(local).join("Games").join(project.dir_slug());
        }
        if let Ok(profile) = std::env::var("USERPROFILE") {
            return PathBuf::from(profile).join("Games").join(project.dir_slug());
        }
    }
    #[cfg(not(target_os = "windows"))]
    {
        if let Ok(home) = std::env::var("HOME") {
            return PathBuf::from(home).join("Games").join(project.dir_slug());
        }
    }
    PathBuf::from(format!("./{}", project.dir_slug()))
}

fn collect_steam_library_roots() -> Vec<PathBuf> {
    let mut steam_roots = Vec::new();

    #[cfg(target_os = "windows")]
    {
        use winreg::enums::*;
        use winreg::RegKey;

        for (root, sub, val) in [
            (HKEY_CURRENT_USER, r"Software\Valve\Steam", "SteamPath"),
            (
                HKEY_LOCAL_MACHINE,
                r"SOFTWARE\WOW6432Node\Valve\Steam",
                "InstallPath",
            ),
            (HKEY_LOCAL_MACHINE, r"SOFTWARE\Valve\Steam", "InstallPath"),
        ] {
            if let Ok(key) = RegKey::predef(root).open_subkey(sub) {
                if let Ok(p) = key.get_value::<String, _>(val) {
                    steam_roots.push(PathBuf::from(p.replace('/', "\\")));
                }
            }
        }
        steam_roots.push(PathBuf::from(r"C:\Program Files (x86)\Steam"));
        steam_roots.push(PathBuf::from(r"C:\Program Files\Steam"));
    }

    #[cfg(not(target_os = "windows"))]
    {
        if let Ok(home) = std::env::var("HOME") {
            let h = PathBuf::from(home);
            steam_roots.push(h.join(".steam/steam"));
            steam_roots.push(h.join(".steam/debian-installation"));
            steam_roots.push(h.join(".local/share/Steam"));
            steam_roots.push(h.join(".var/app/com.valvesoftware.Steam/.local/share/Steam"));
            steam_roots.push(h.join("snap/steam/common/.local/share/Steam"));
        }
    }

    let mut common_dirs = Vec::new();
    let mut seen = std::collections::HashSet::new();

    for root in steam_roots {
        if !root.exists() {
            continue;
        }
        let default_common = root.join("steamapps/common");
        if default_common.exists() && seen.insert(default_common.clone()) {
            common_dirs.push(default_common);
        }

        // Parse Steam libraryfolders.vdf to discover Steam libraries on D:, E:, external drives, etc.
        for vdf_path in [
            root.join("steamapps/libraryfolders.vdf"),
            root.join("config/libraryfolders.vdf"),
        ] {
            if let Ok(text) = fs::read_to_string(&vdf_path) {
                for line in text.lines() {
                    let trimmed = line.trim();
                    if let Some(rest) = trimmed.strip_prefix("\"path\"") {
                        let raw = rest.trim().trim_matches('"').replace("\\\\", "\\");
                        if !raw.is_empty() {
                            let common = PathBuf::from(raw).join("steamapps/common");
                            if common.exists() && seen.insert(common.clone()) {
                                common_dirs.push(common);
                            }
                        }
                    }
                }
            }
        }
    }

    common_dirs
}

fn get_candidate_search_dirs() -> Vec<PathBuf> {
    let mut dirs = collect_steam_library_roots();

    #[cfg(target_os = "windows")]
    {
        dirs.push(PathBuf::from(r"C:\Games"));
        dirs.push(PathBuf::from(r"D:\Games"));
        dirs.push(PathBuf::from(r"E:\Games"));
        dirs.push(PathBuf::from(r"C:\GOG Games"));
        dirs.push(PathBuf::from(r"D:\GOG Games"));
        dirs.push(PathBuf::from(r"C:\Program Files (x86)"));
        dirs.push(PathBuf::from(r"C:\Program Files"));
        if let Ok(local) = std::env::var("LOCALAPPDATA") {
            let l = PathBuf::from(&local);
            dirs.push(l.join("Games"));
            dirs.push(l.join("Programs"));
            dirs.push(l.join("GameJoltClient").join("Games"));
        }
        if let Ok(roaming) = std::env::var("APPDATA") {
            dirs.push(PathBuf::from(roaming).join("itch").join("apps"));
        }
        if let Ok(profile) = std::env::var("USERPROFILE") {
            let p = PathBuf::from(profile);
            dirs.push(p.clone());
            for sub in ["Games", "Desktop", "Downloads", "Documents", "Bureau", "Téléchargements"] {
                dirs.push(p.join(sub));
            }
        }
    }

    #[cfg(not(target_os = "windows"))]
    {
        if let Ok(home) = std::env::var("HOME") {
            let h = PathBuf::from(home);
            dirs.push(h.clone());
            for sub in [
                "Games",
                "GOG Games",
                ".local/share/games",
                ".local/share/itch/apps",
                "Desktop",
                "Bureau",
                "Downloads",
                "Téléchargements",
            ] {
                dirs.push(h.join(sub));
            }
        }
    }

    if let Ok(cwd) = std::env::current_dir() {
        dirs.push(cwd);
    }

    dirs
}

pub fn has_game_data(dir: &Path) -> bool {
    dir.join("data.win").exists()
        || dir.join("assets/game.unx").exists()
        || dir.join("game.unx").exists()
        || dir.join("runner").exists()
}

pub fn resolve_data_file(dir: &Path) -> Option<(PathBuf, bool)> {
    if dir.join("assets/game.unx").exists() {
        Some((dir.join("assets/game.unx"), true))
    } else if dir.join("game.unx").exists() {
        Some((dir.join("game.unx"), true))
    } else if dir.join("data.win").exists() {
        Some((dir.join("data.win"), false))
    } else {
        None
    }
}

fn name_matches_project(folder_name: &str, project: GameProject) -> bool {
    let n = folder_name.to_ascii_lowercase();
    match project {
        GameProject::Undertale => {
            n == "undertale" || n == "undertale fr" || n == "undertale_fr"
        }
        GameProject::UndertaleYellow => {
            !n.contains("red") && ((n.contains("undertale") && n.contains("yellow")) || n == "uty")
        }
        GameProject::RedAndYellow => {
            n.contains("red") && n.contains("yellow")
        }
    }
}

pub fn detect_game_path(project: GameProject) -> Option<PathBuf> {
    let folders: &[&str] = match project {
        GameProject::Undertale => &["Undertale", "UNDERTALE", "Undertale FR"],
        GameProject::UndertaleYellow => &[
            "Undertale Yellow",
            "Undertale Yellow FR",
            "UndertaleYellow",
            "UndertaleYellowFR",
            "Undertale.Yellow",
            "Undertale_Yellow",
        ],
        GameProject::RedAndYellow => &[
            "Undertale Red & Yellow",
            "Undertale Red & Yellow FR",
            "Undertale Red and Yellow",
            "Undertale Red and Yellow FR",
            "UndertaleRedAndYellow",
        ],
    };

    let roots = get_candidate_search_dirs();

    // 1. Correspondance directe exacte + 1 sous-niveau (ex: ~/Games/UndertaleYellowFR ou ~/UndertaleYellowFR/Undertale Yellow...)
    for root in &roots {
        for folder in folders {
            let candidate = root.join(folder);
            if candidate.is_dir() {
                if has_game_data(&candidate) {
                    return Some(candidate);
                }
                if let Ok(entries) = fs::read_dir(&candidate) {
                    for ent in entries.flatten() {
                        let sub = ent.path();
                        if sub.is_dir() && has_game_data(&sub) {
                            return Some(sub);
                        }
                    }
                }
            }
        }
    }

    // 2. Recherche heuristique sur 2 niveaux pour dossiers décompressés ou personnalisés (ex: "Undertale Yellow v1_1PatchFr213")
    for root in &roots {
        let Ok(entries) = fs::read_dir(root) else {
            continue;
        };
        for ent in entries.flatten() {
            let p = ent.path();
            if !p.is_dir() {
                continue;
            }
            let Some(name) = p.file_name().and_then(|s| s.to_str()) else {
                continue;
            };
            if name_matches_project(name, project) {
                if has_game_data(&p) {
                    return Some(p);
                }
                if let Ok(sub_entries) = fs::read_dir(&p) {
                    for sub_ent in sub_entries.flatten() {
                        let sub = sub_ent.path();
                        if sub.is_dir() && has_game_data(&sub) {
                            return Some(sub);
                        }
                    }
                }
            }
        }
    }

    None
}

pub fn detect_all_games() -> HashMap<GameProject, Option<PathBuf>> {
    let mut map = HashMap::new();
    for &p in &GameProject::ALL {
        map.insert(p, detect_game_path(p));
    }
    map
}

pub fn is_project_patched(
    project: GameProject,
    dir: &Path,
    version_data: Option<&VersionResponse>,
) -> bool {
    let Some((data_file, _is_unx)) = resolve_data_file(dir) else {
        return false;
    };

    let Some(current_hash) = calculate_file_sha256(&data_file) else {
        return false;
    };

    let expected_ver = version_data
        .and_then(|v| v.projects.get(project.api_key()))
        .map(|p| p.version.as_str())
        .unwrap_or_else(|| project.fallback_version());

    if matches_known_hash(project, &current_hash) {
        return true;
    }

    let marker_path = dir.join(".undertale_fr_state.json");
    if let Ok(raw) = fs::read_to_string(&marker_path) {
        if let Some(marker) = LocalFrMarker::from_json(&raw) {
            return marker.project == project.api_key()
                && marker.version == expected_ver
                && marker.sha256.eq_ignore_ascii_case(&current_hash);
        }
    }

    false
}

pub fn matches_known_hash(project: GameProject, hash: &str) -> bool {
    match project {
        GameProject::UndertaleYellow => LATEST_UTY_HASHES.contains(&hash),
        GameProject::RedAndYellow => LATEST_RY_HASHES.contains(&hash),
        GameProject::Undertale => false,
    }
}

pub fn write_fr_marker(dir: &Path, project: GameProject, version: &str, data_file: &Path) {
    if let Some(sha) = calculate_file_sha256(data_file) {
        let marker = LocalFrMarker {
            project: project.api_key().to_string(),
            version: version.to_string(),
            sha256: sha,
        };
        let _ = fs::write(dir.join(".undertale_fr_state.json"), marker.to_json());
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn matches_project_folder_names() {
        assert!(name_matches_project("UndertaleYellowFR", GameProject::UndertaleYellow));
        assert!(name_matches_project(
            "Undertale Yellow v1_1PatchFr213",
            GameProject::UndertaleYellow
        ));
        assert!(name_matches_project("uty", GameProject::UndertaleYellow));
        assert!(!name_matches_project(
            "Undertale Red and Yellow FR",
            GameProject::UndertaleYellow
        ));
        assert!(!name_matches_project(
            "Undertale Red and Yellow FR",
            GameProject::Undertale
        ));
        assert!(name_matches_project(
            "Undertale Red and Yellow FR",
            GameProject::RedAndYellow
        ));
    }

    #[test]
    fn detects_local_uty_when_present() {
        let detected = detect_game_path(GameProject::UndertaleYellow);
        if Path::new("/home/cronos/Games/UndertaleYellowFR").is_dir() {
            assert!(
                detected.is_some(),
                "Undertale Yellow local install should be auto-detected"
            );
        }
    }
}
