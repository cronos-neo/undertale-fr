pub mod archive;
pub mod network;
pub mod xdelta;

pub use network::fetch_versions;
#[cfg(test)]
pub use xdelta::apply_xdelta_patch;

use self::archive::{extract_zip, find_files_named, verify_expected_sha256};
use self::network::download_file;
use self::xdelta::apply_xdelta_patch as decode_xdelta;
use crate::detect::{
    calculate_file_sha256, detect_all_games, get_default_install_dir, has_game_data,
    is_project_patched, resolve_data_file, write_fr_marker,
};
use crate::models::{
    lock_state, AppState, GameProject, InstallMode, ProjectVersion, Step, SuccessKind,
    ASSETS_URL_RY, RUNNER_URL_LINUX, RY_OLD_FR_HASH, RY_VANILLA_UT_HASH,
};
use crate::os::{try_create_shortcut, write_smart_runner_script, TempDir};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex};
use std::time::Duration;

fn set_status(state_mutex: &Arc<Mutex<AppState>>, msg: &str, progress: f32) {
    if let Ok(mut s) = state_mutex.lock() {
        s.status_message = msg.to_string();
        s.progress = progress;
    }
}

fn set_error(state_mutex: &Arc<Mutex<AppState>>, msg: impl Into<String>) {
    if let Ok(mut state) = state_mutex.lock() {
        state.current_step = Step::Error;
        state.error_message = msg.into();
        state.is_patching = false;
    }
}

fn finish_success(
    state_mutex: &Arc<Mutex<AppState>>,
    project: GameProject,
    game_dir: PathBuf,
    kind: SuccessKind,
    version: String,
    message: String,
) {
    let detected = detect_all_games();
    if let Ok(mut state) = state_mutex.lock() {
        state.detected_games = detected;
        if kind != SuccessKind::Restored {
            state.already_patched_projects.insert(project);
        } else {
            state.already_patched_projects.remove(&project);
        }
        state.final_game_dir = Some(game_dir);
        state.success_kind = kind;
        state.patched_version = version;
        state.success_message = message;
        state.progress = 1.0;
        state.current_step = Step::Success;
        state.is_patching = false;
    }
}

fn find_local_repack(project: GameProject, manual: Option<PathBuf>) -> Option<PathBuf> {
    if let Some(p) = manual.filter(|p| p.exists()) {
        return Some(p);
    }
    let names: &[&str] = match project {
        GameProject::UndertaleYellow => &[
            "Undertale.Yellow.v1_1PatchFr.zip",
            "undertale-yellow-repack.zip",
            "repack.zip",
        ],
        GameProject::RedAndYellow => &[
            "Undertale.Red.and.Yellow.v2.1.4.FR.Windows.zip",
            "Undertale.Red.and.Yellow.v2.1.4.FR.Linux.zip",
            "ry-repack.zip",
        ],
        GameProject::Undertale => &[],
    };
    for base in [PathBuf::from("."), PathBuf::from("./downloads")] {
        for n in names {
            let p = base.join(n);
            if p.exists() {
                return Some(p);
            }
        }
    }
    None
}

fn finalize_install(
    state_mutex: &Arc<Mutex<AppState>>,
    project: GameProject,
    dir: PathBuf,
    data_file: Option<&Path>,
    create_shortcut: bool,
    target_version: String,
    message: String,
) {
    write_smart_runner_script(&dir);
    if let Some(df) = data_file {
        write_fr_marker(&dir, project, &target_version, df);
    } else if let Some((df, _)) = resolve_data_file(&dir) {
        write_fr_marker(&dir, project, &target_version, &df);
    }
    if create_shortcut {
        let _ = try_create_shortcut(project, &dir);
    }
    finish_success(
        state_mutex,
        project,
        dir,
        SuccessKind::Installed,
        target_version,
        message,
    );
}

fn handle_restore(
    state_mutex: &Arc<Mutex<AppState>>,
    project: GameProject,
    custom_dir: PathBuf,
    target_version: String,
) {
    let Some((data_file, _)) = resolve_data_file(&custom_dir) else {
        set_error(state_mutex, "Dossier du jeu invalide ou introuvable.");
        return;
    };
    let bak = data_file.with_extension(format!(
        "{}.bak",
        data_file.extension().and_then(|s| s.to_str()).unwrap_or("win")
    ));
    if !bak.exists() {
        set_error(
            state_mutex,
            "Aucune sauvegarde originale (.bak) trouvée dans ce dossier.",
        );
        return;
    }
    if let Err(e) = fs::copy(&bak, &data_file) {
        set_error(state_mutex, format!("Échec de restauration : {}", e));
        return;
    }
    let _ = fs::remove_file(custom_dir.join(".undertale_fr_state.json"));
    finish_success(
        state_mutex,
        project,
        custom_dir,
        SuccessKind::Restored,
        target_version,
        "Le jeu a été restauré dans sa version originale (anglaise).".to_string(),
    );
}

#[allow(clippy::too_many_arguments)]
fn handle_auto_repack(
    state_mutex: &Arc<Mutex<AppState>>,
    temp_dir: &Path,
    project: GameProject,
    proj_meta: Option<&ProjectVersion>,
    auto_dir: PathBuf,
    manual_repack: Option<PathBuf>,
    create_shortcut: bool,
    target_version: String,
) {
    let target_dir = if auto_dir.as_os_str().is_empty() {
        get_default_install_dir(project)
    } else {
        auto_dir
    };
    if let Err(e) = fs::create_dir_all(&target_dir) {
        set_error(state_mutex, format!("Impossible de créer le dossier : {}", e));
        return;
    }

    let zip_to_extract = if let Some(local) = find_local_repack(project, manual_repack) {
        set_status(state_mutex, "Extraction de l'archive locale...", 0.55);
        local
    } else {
        let repack_url = if cfg!(target_os = "linux") && project == GameProject::RedAndYellow {
            proj_meta
                .and_then(|m| m.repack_linux_url.clone())
                .unwrap_or_else(|| {
                    "https://undertale-fr.cronos.build/downloads/Undertale.Red.and.Yellow.v2.1.4.FR.Linux.zip"
                        .to_string()
                })
        } else if project == GameProject::UndertaleYellow {
            proj_meta.and_then(|m| m.repack_url.clone()).unwrap_or_else(|| {
                "https://undertale-fr.cronos.build/downloads/Undertale.Yellow.v1_1PatchFr.zip"
                    .to_string()
            })
        } else {
            proj_meta.and_then(|m| m.repack_url.clone()).unwrap_or_else(|| {
                "https://undertale-fr.cronos.build/downloads/Undertale.Red.and.Yellow.v2.1.4.FR.Windows.zip"
                    .to_string()
            })
        };

        set_status(state_mutex, "Téléchargement du pack complet...", 0.1);
        let dl_zip = temp_dir.join("repack.zip");
        if let Err(e) = download_file(&repack_url, &dl_zip, state_mutex, 0.1, 0.72) {
            set_error(state_mutex, format!("Échec du téléchargement : {}", e));
            return;
        }
        dl_zip
    };

    set_status(state_mutex, "Décompression des fichiers du jeu...", 0.78);
    if let Err(e) = extract_zip(&zip_to_extract, &target_dir) {
        set_error(state_mutex, format!("Échec d'extraction : {}", e));
        return;
    }

    let final_dir = if !has_game_data(&target_dir) {
        fs::read_dir(&target_dir)
            .ok()
            .and_then(|entries| {
                entries
                    .flatten()
                    .map(|e| e.path())
                    .find(|p| p.is_dir() && has_game_data(p))
            })
            .unwrap_or_else(|| target_dir.clone())
    } else {
        target_dir
    };

    finalize_install(
        state_mutex,
        project,
        final_dir,
        None,
        create_shortcut,
        target_version,
        "Installation complète terminée avec succès !".to_string(),
    );
}

#[allow(clippy::too_many_arguments)]
fn handle_undertale_steam(
    state_mutex: &Arc<Mutex<AppState>>,
    temp_dir: &Path,
    proj_meta: Option<&ProjectVersion>,
    game_path: PathBuf,
    original_file: &Path,
    backup_file: &Path,
    is_unx: bool,
    backup_data: bool,
    create_shortcut: bool,
    target_version: String,
) {
    let patch_url = if is_unx {
        proj_meta.and_then(|m| m.patch_linux_url.clone()).unwrap_or_else(|| {
            "https://undertale-fr.cronos.build/downloads/UT_FR_lin_V1.8.zip".to_string()
        })
    } else {
        proj_meta.and_then(|m| m.patch_url.clone()).unwrap_or_else(|| {
            "https://undertale-fr.cronos.build/downloads/UT_FR_win_V1.8.zip".to_string()
        })
    };

    let (local_xdelta_name, local_zip_name) = if is_unx {
        ("ut-fr-linux-v1.8.xdelta", "UT_FR_lin_V1.8.zip")
    } else {
        ("ut-fr-win-v1.8.xdelta", "UT_FR_win_V1.8.zip")
    };

    let extract_dest = temp_dir.join("ut_ext");
    let _ = fs::create_dir_all(&extract_dest);

    let local_direct = [
        PathBuf::from("./patches").join(local_xdelta_name),
        PathBuf::from("./downloads").join(local_xdelta_name),
        PathBuf::from(local_xdelta_name),
    ]
    .into_iter()
    .find(|p| p.exists());

    let xdelta_path = if let Some(lp) = local_direct {
        lp
    } else {
        let patch_pkg = temp_dir.join(if patch_url.ends_with(".xdelta") {
            local_xdelta_name
        } else {
            "ut_patch.zip"
        });
        let local_zip = [
            PathBuf::from("./patches").join(local_zip_name),
            PathBuf::from("./downloads").join(local_zip_name),
            PathBuf::from(local_zip_name),
        ]
        .into_iter()
        .find(|p| p.exists());

        if let Some(lz) = local_zip {
            let _ = fs::copy(lz, &patch_pkg);
        } else {
            set_status(state_mutex, "Téléchargement du patch officiel Undertale FR...", 0.2);
            if let Err(e) = download_file(&patch_url, &patch_pkg, state_mutex, 0.2, 0.65) {
                set_error(state_mutex, format!("Échec du téléchargement : {}", e));
                return;
            }
        }

        if patch_pkg.extension().and_then(|s| s.to_str()) == Some("xdelta") {
            patch_pkg
        } else {
            if let Err(e) = extract_zip(&patch_pkg, &extract_dest) {
                set_error(state_mutex, format!("Échec d'extraction du patch : {}", e));
                return;
            }
            let mut candidates = Vec::new();
            find_files_named(&extract_dest, local_xdelta_name, &mut candidates);
            if candidates.is_empty() {
                find_files_named(&extract_dest, "patch.xdelta", &mut candidates);
            }
            match candidates.into_iter().next() {
                Some(found) => found,
                None => {
                    set_error(
                        state_mutex,
                        "Aucun fichier .xdelta compatible trouvé dans l'archive Undertale FR.",
                    );
                    return;
                }
            }
        }
    };

    if backup_data && !backup_file.exists() {
        let _ = fs::copy(original_file, backup_file);
    }
    let source_for_patch = if backup_file.exists() { backup_file } else { original_file };

    set_status(state_mutex, "Application du patch xdelta3 Undertale FR...", 0.8);
    if let Err(e) = decode_xdelta(source_for_patch, &xdelta_path, original_file) {
        set_error(
            state_mutex,
            format!(
                "Échec du patch xdelta3 Undertale FR :\n{}\nAssurez-vous que votre copie Steam d'Undertale (v1.08) n'est pas déjà modifiée.",
                e
            ),
        );
        return;
    }

    let mut mus = Vec::new();
    find_files_named(&extract_dest, "mus_ohyes.ogg", &mut mus);
    if let Some(ohyes) = mus.first() {
        if is_unx {
            let _ = fs::copy(ohyes, game_path.join("assets/mus_ohyes.ogg"));
        }
        let _ = fs::copy(ohyes, game_path.join("mus_ohyes.ogg"));
    }

    finalize_install(
        state_mutex,
        GameProject::Undertale,
        game_path,
        Some(original_file),
        create_shortcut,
        target_version,
        "Undertale a été traduit en français avec succès !".to_string(),
    );
}

#[allow(clippy::too_many_arguments)]
fn handle_fangame_xdelta(
    state_mutex: &Arc<Mutex<AppState>>,
    temp_dir: &Path,
    project: GameProject,
    proj_meta: Option<&ProjectVersion>,
    game_path: PathBuf,
    original_file: &Path,
    backup_file: &Path,
    is_unx: bool,
    backup_data: bool,
    create_shortcut: bool,
    target_version: String,
) {
    let orig_hash = calculate_file_sha256(original_file).unwrap_or_default();
    let orig_size = fs::metadata(original_file).map(|m| m.len()).unwrap_or(0);
    let is_vanilla = orig_hash == RY_VANILLA_UT_HASH || orig_size < 75_000_000;
    let is_old_fr = orig_hash == RY_OLD_FR_HASH;

    let (patch_url, expected_sha, local_names): (String, Option<String>, Vec<&str>) = match project {
        GameProject::UndertaleYellow => (
            proj_meta
                .and_then(|m| m.patch_url.clone())
                .unwrap_or_else(|| "https://undertale-fr.cronos.build/downloads/uty-fr-v0.5.0.xdelta".to_string()),
            proj_meta.and_then(|m| m.patch.as_ref()).map(|p| p.sha256.clone()),
            vec!["uty-fr-v0.5.0.xdelta"],
        ),
        GameProject::RedAndYellow if is_unx => (
            proj_meta
                .and_then(|m| m.patch_linux_url.clone())
                .unwrap_or_else(|| "https://undertale-fr.cronos.build/downloads/ry-fr-linux-v2.1.4.xdelta".to_string()),
            proj_meta.and_then(|m| m.patch_linux.as_ref()).map(|p| p.sha256.clone()),
            vec!["ry-fr-linux-v2.1.4.xdelta"],
        ),
        GameProject::RedAndYellow if is_vanilla => (
            proj_meta
                .and_then(|m| m.patch_vanilla_url.clone())
                .unwrap_or_else(|| "https://undertale-fr.cronos.build/downloads/ry-fr-vanilla-v2.2.0.xdelta".to_string()),
            None,
            vec!["ry-fr-vanilla-v2.2.0.xdelta"],
        ),
        GameProject::RedAndYellow if is_old_fr => (
            "https://undertale-fr.cronos.build/downloads/ry-fr-update-from-old-v2.2.0.xdelta".to_string(),
            None,
            vec!["ry-fr-update-from-old-v2.2.0.xdelta"],
        ),
        GameProject::RedAndYellow => (
            proj_meta
                .and_then(|m| m.patch_url.clone())
                .unwrap_or_else(|| "https://undertale-fr.cronos.build/downloads/ry-fr-v2.2.0.xdelta".to_string()),
            proj_meta.and_then(|m| m.patch.as_ref()).map(|p| p.sha256.clone()),
            vec!["ry-fr-v2.2.0.xdelta", "ry-fr-v2.1.4.xdelta"],
        ),
        GameProject::Undertale => unreachable!(),
    };

    let mut patch_path = temp_dir.join("patch.xdelta");
    let mut found_local = false;
    'outer: for dir in [PathBuf::from("./patches"), PathBuf::from("../patches"), PathBuf::from(".")] {
        for name in &local_names {
            let cand = dir.join(name);
            if cand.exists() {
                patch_path = cand;
                found_local = true;
                break 'outer;
            }
        }
    }

    if !found_local {
        set_status(state_mutex, "Téléchargement du patch différentiel...", 0.2);
        if let Err(e) = download_file(&patch_url, &patch_path, state_mutex, 0.2, 0.72) {
            set_error(state_mutex, format!("Échec du téléchargement du patch :\n{}", e));
            return;
        }
        if let Err(e) = verify_expected_sha256(&patch_path, expected_sha.as_deref()) {
            set_error(state_mutex, e);
            return;
        }
    }

    if backup_data && !backup_file.exists() {
        set_status(state_mutex, "Création d'une sauvegarde originale (.bak)...", 0.75);
        if let Err(e) = fs::copy(original_file, backup_file) {
            set_error(state_mutex, format!("Sauvegarde .bak impossible : {}", e));
            return;
        }
    }

    set_status(state_mutex, "Application du patch xdelta3...", 0.82);
    let source_for_patch = if backup_file.exists() && !is_old_fr {
        backup_file
    } else {
        original_file
    };
    if let Err(e) = decode_xdelta(source_for_patch, &patch_path, original_file) {
        set_error(state_mutex, e);
        return;
    }

    if project == GameProject::RedAndYellow {
        let assets_target = if is_unx { game_path.join("assets") } else { game_path.clone() };
        if !assets_target.join("mus_options_yellow.ogg").exists() {
            set_status(state_mutex, "Téléchargement des musiques & sprites Red & Yellow...", 0.90);
            let assets_url = proj_meta.and_then(|m| m.assets_url.as_deref()).unwrap_or(ASSETS_URL_RY);
            let assets_zip = temp_dir.join("ry-assets.zip");
            if download_file(assets_url, &assets_zip, state_mutex, 0.90, 0.96).is_ok() {
                let _ = extract_zip(&assets_zip, &assets_target);
            }
        }
        if is_unx && !game_path.join("runner").exists() {
            let _ = download_file(RUNNER_URL_LINUX, &game_path.join("runner"), state_mutex, 0.96, 0.99);
        }
    }

    std::thread::sleep(Duration::from_millis(80));
    finalize_install(
        state_mutex,
        project,
        game_path,
        Some(original_file),
        create_shortcut,
        target_version,
        format!("{} a été traduit en français avec succès !", project.title()),
    );
}

pub fn start_patching_process(state_mutex: Arc<Mutex<AppState>>) {
    let (
        project,
        mode,
        custom_dir,
        auto_dir,
        manual_repack,
        backup_data,
        create_shortcut,
        is_restore,
        force_reinstall,
        version_data,
        target_version,
    ) = {
        let state = lock_state(&state_mutex);
        let target_ver = state.target_version_label(state.selected_project);
        (
            state.selected_project,
            state.install_mode,
            PathBuf::from(state.custom_dir.trim()),
            PathBuf::from(state.auto_install_dir.trim()),
            state.manual_repack_path.clone(),
            state.backup_data,
            state.create_shortcut,
            state.is_restore_mode,
            state.force_reinstall,
            state.version_data.clone(),
            target_ver,
        )
    };

    let temp_dir = match TempDir::new() {
        Ok(d) => d,
        Err(e) => {
            set_error(&state_mutex, e);
            return;
        }
    };
    let proj_meta = version_data.as_ref().and_then(|v| v.projects.get(project.api_key()));

    if is_restore {
        handle_restore(&state_mutex, project, custom_dir, target_version);
        return;
    }

    if mode == InstallMode::AutoRepack && project.supports_repack() {
        handle_auto_repack(
            &state_mutex,
            temp_dir.path(),
            project,
            proj_meta,
            auto_dir,
            manual_repack,
            create_shortcut,
            target_version,
        );
        return;
    }

    let Some((original_file, is_unx)) = resolve_data_file(&custom_dir) else {
        set_error(&state_mutex, "Aucun fichier de jeu (data.win / game.unx) trouvé dans ce dossier.");
        return;
    };

    if !force_reinstall && is_project_patched(project, &custom_dir, version_data.as_ref()) {
        write_smart_runner_script(&custom_dir);
        if create_shortcut {
            let _ = try_create_shortcut(project, &custom_dir);
        }
        finish_success(
            &state_mutex,
            project,
            custom_dir,
            SuccessKind::AlreadyUpToDate,
            target_version.clone(),
            format!(
                "Votre jeu {} possède déjà la dernière traduction française (v{}).",
                project.title(),
                target_version
            ),
        );
        return;
    }

    let backup_file = original_file.with_extension(format!(
        "{}.bak",
        original_file.extension().and_then(|s| s.to_str()).unwrap_or("win")
    ));

    if project == GameProject::Undertale {
        handle_undertale_steam(
            &state_mutex,
            temp_dir.path(),
            proj_meta,
            custom_dir,
            &original_file,
            &backup_file,
            is_unx,
            backup_data,
            create_shortcut,
            target_version,
        );
    } else {
        handle_fangame_xdelta(
            &state_mutex,
            temp_dir.path(),
            project,
            proj_meta,
            custom_dir,
            &original_file,
            &backup_file,
            is_unx,
            backup_data,
            create_shortcut,
            target_version,
        );
    }
}
