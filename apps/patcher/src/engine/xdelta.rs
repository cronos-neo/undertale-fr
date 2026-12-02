use std::ffi::{CStr, CString};
use std::fs;
use std::os::raw::{c_char, c_int};
use std::path::Path;

#[used]
static _LINK_LZMA: unsafe extern "C" fn(
    *mut lzma_sys::lzma_stream,
    lzma_sys::lzma_action,
) -> lzma_sys::lzma_ret = lzma_sys::lzma_code;

extern "C" {
    fn xd3_decode_file(
        src_path: *const c_char,
        patch_path: *const c_char,
        out_path: *const c_char,
        err_buf: *mut c_char,
        err_len: c_int,
    ) -> c_int;
}

pub fn apply_xdelta_patch(source: &Path, patch: &Path, target: &Path) -> Result<(), String> {
    let tmp_out = target.with_extension("xdelta_tmp");
    let c_src = CString::new(source.to_string_lossy().as_bytes())
        .map_err(|_| "Chemin source invalide (caractère nul)".to_string())?;
    let c_patch = CString::new(patch.to_string_lossy().as_bytes())
        .map_err(|_| "Chemin patch invalide (caractère nul)".to_string())?;
    let c_out = CString::new(tmp_out.to_string_lossy().as_bytes())
        .map_err(|_| "Chemin destination invalide (caractère nul)".to_string())?;

    let mut err_buf = vec![0u8; 512];
    let rc = unsafe {
        xd3_decode_file(
            c_src.as_ptr(),
            c_patch.as_ptr(),
            c_out.as_ptr(),
            err_buf.as_mut_ptr() as *mut c_char,
            err_buf.len() as c_int,
        )
    };

    if rc != 0 {
        let _ = fs::remove_file(&tmp_out);
        let msg = unsafe { CStr::from_ptr(err_buf.as_ptr() as *const c_char) }
            .to_string_lossy()
            .to_string();
        let lower = msg.to_lowercase();
        if lower.contains("checksum") || lower.contains("invalid") || lower.contains("target window") {
            return Err(
                "Les fichiers sources du jeu ne correspondent pas au patch attendu.\n\n\
                • Si vous aviez déjà installé un autre mod, restaurez les fichiers originaux (ou vérifiez l'intégrité via Steam).\n\
                • Pour une installation propre en un clic, utilisez le mode « Télécharger le jeu complet » s'il est disponible."
                    .to_string(),
            );
        }
        return Err(format!("Erreur de décodage xdelta3 : {}", msg));
    }

    fs::rename(&tmp_out, target).map_err(|e| {
        let _ = fs::remove_file(&tmp_out);
        format!("Échec du remplacement final : {}", e)
    })?;
    Ok(())
}
