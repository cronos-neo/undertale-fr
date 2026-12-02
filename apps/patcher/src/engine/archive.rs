use crate::detect::calculate_file_sha256;
use std::fs::{self, File};
use std::path::{Path, PathBuf};

pub fn extract_zip(zip_path: &Path, dest_path: &Path) -> Result<(), String> {
    let file = File::open(zip_path).map_err(|e| format!("Ouverture ZIP impossible : {}", e))?;
    let mut archive =
        zip::ZipArchive::new(file).map_err(|e| format!("Archive ZIP invalide : {}", e))?;

    for i in 0..archive.len() {
        let mut entry = archive
            .by_index(i)
            .map_err(|e| format!("Lecture entrée ZIP : {}", e))?;
        if entry.is_symlink() {
            continue;
        }
        if entry.size() > 2 * 1024 * 1024 * 1024 {
            return Err("Entrée ZIP trop volumineuse (> 2 Go refusée par sécurité)".to_string());
        }
        let Some(rel_path) = entry.enclosed_name().map(|p| p.to_path_buf()) else {
            continue;
        };
        let out_path = dest_path.join(rel_path);

        if entry.is_dir() {
            fs::create_dir_all(&out_path)
                .map_err(|e| format!("Création dossier impossible : {}", e))?;
            continue;
        }

        if let Some(parent) = out_path.parent() {
            fs::create_dir_all(parent)
                .map_err(|e| format!("Création dossier parent impossible : {}", e))?;
        }

        let mut out_file = File::create(&out_path)
            .map_err(|e| format!("Création fichier {} impossible : {}", out_path.display(), e))?;
        std::io::copy(&mut entry, &mut out_file)
            .map_err(|e| format!("Extraction {} impossible : {}", out_path.display(), e))?;

        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            if let Some(mode) = entry.unix_mode() {
                if mode & 0o111 != 0 {
                    let _ = fs::set_permissions(&out_path, fs::Permissions::from_mode(mode & 0o777));
                }
            }
        }
    }
    Ok(())
}

pub fn verify_expected_sha256(path: &Path, expected: Option<&str>) -> Result<(), String> {
    let Some(exp) = expected.map(str::trim).filter(|s| !s.is_empty()) else {
        return Ok(());
    };
    let actual = calculate_file_sha256(path)
        .ok_or_else(|| "Impossible de calculer le SHA-256 du fichier téléchargé.".to_string())?;
    if !actual.eq_ignore_ascii_case(exp) {
        return Err(format!(
            "Intégrité SHA-256 invalide (attendu {}, reçu {}). Téléchargement potentiellement corrompu.",
            &exp[..12.min(exp.len())],
            &actual[..12.min(actual.len())]
        ));
    }
    Ok(())
}

pub fn find_files_named(dir: &Path, target_name: &str, out: &mut Vec<PathBuf>) {
    let Ok(entries) = fs::read_dir(dir) else {
        return;
    };
    for entry in entries.flatten() {
        let path = entry.path();
        if path.is_dir() {
            find_files_named(&path, target_name, out);
        } else if path
            .file_name()
            .and_then(|n| n.to_str())
            .map(|s| s.eq_ignore_ascii_case(target_name))
            .unwrap_or(false)
        {
            out.push(path);
        }
    }
}
