use crate::json::{escape_json_str, parse as parse_json, JsonValue};
use std::collections::{HashMap, HashSet};
use std::path::PathBuf;
use std::sync::{Mutex, MutexGuard};

pub const APP_USER_AGENT: &str = "UndertaleTrilogyPatcher/1.0.0 (Cronos-Anthan)";
pub const VERSIONS_URL: &str = "https://undertale-fr.cronos.build/downloads/versions.json";
pub const VERSIONS_FALLBACK_URL: &str =
    "https://raw.githubusercontent.com/cronos-neo/undertale-fr/main/patches/versions.json";
pub const DISCORD_URL: &str = "https://discord.gg/mAwZBxhSSf";
pub const WEBSITE_URL: &str = "https://undertale-fr.cronos.build";

pub const ASSETS_URL_RY: &str = "https://undertale-fr.cronos.build/downloads/ry-assets.zip";
pub const RUNNER_URL_LINUX: &str = "https://undertale-fr.cronos.build/downloads/runner";

pub const LATEST_UTY_HASHES: &[&str] = &[
    "505ca0dbbb7743c833cebdc84f2892890ce84c5da6115c7d30707fe5f05dd873",
    "04bb6832cf93e24b84317b571f09a8e95e7eca6c050019d114a5954ce2949ea",
];

pub const LATEST_RY_HASHES: &[&str] = &[
    "90dd4f6c1b7250f4bf86349c98d82c432d01f89d30cbb3464ca8a0a9cce445b2",
    "44db584f7d0f85d917f854f0749d513fd54b24108f17037a05d5a3064578d169",
    "22378c9a9419995b2e46b34589268ca4cd52e4bcbbf2698cef13579910bd5a40",
    "52215f9dd2b4601aada2df114728237277c596cd7b6c2d3b981799e8cb868ff4",
    "7aa4af0922535b547a7ca39a7c75de78623b866a3fd67b65830159cc94d686ba",
    "d1172bce87593c08707538cf25430df717d6cbac85f48589815cc0ce8d4fe12c",
];

pub const RY_VANILLA_UT_HASH: &str =
    "b718f8223a5bb31979ffeed10be6140c857b882fc0d0462b89d6287ae38c81c7";
pub const RY_OLD_FR_HASH: &str =
    "6e131d2efbe0fd36fd96e76e909dd754b3909fec87e769f7792a17c6ded22d86";

pub fn lock_state<T>(m: &Mutex<T>) -> MutexGuard<'_, T> {
    m.lock().unwrap_or_else(|e| e.into_inner())
}

#[derive(Debug, Clone)]
pub struct PatchMetadata {
    pub sha256: String,
}

impl PatchMetadata {
    fn from_val(v: &JsonValue) -> Option<Self> {
        let sha256 = v.get_str("sha256").unwrap_or_default();
        Some(Self { sha256 })
    }
}

#[derive(Debug, Clone)]
pub struct ProjectVersion {
    pub version: String,
    pub patch_url: Option<String>,
    pub patch_vanilla_url: Option<String>,
    pub patch_linux_url: Option<String>,
    pub repack_url: Option<String>,
    pub repack_linux_url: Option<String>,
    pub assets_url: Option<String>,
    pub patch: Option<PatchMetadata>,
    pub patch_linux: Option<PatchMetadata>,
}

#[derive(Debug, Clone)]
pub struct VersionResponse {
    pub projects: HashMap<String, ProjectVersion>,
}

impl VersionResponse {
    pub fn parse(raw: &str) -> Option<Self> {
        let root = parse_json(raw).ok()?;
        let projs_obj = root.get("projects")?.as_object()?;
        let mut projects = HashMap::new();
        for (k, v) in projs_obj {
            let Some(version) = v.get_str("version") else {
                continue;
            };
            projects.insert(
                k.clone(),
                ProjectVersion {
                    version,
                    patch_url: v.get_str("patch_url"),
                    patch_vanilla_url: v.get_str("patch_vanilla_url"),
                    patch_linux_url: v.get_str("patch_linux_url"),
                    repack_url: v.get_str("repack_url"),
                    repack_linux_url: v.get_str("repack_linux_url"),
                    assets_url: v.get_str("assets_url"),
                    patch: v.get("patch").and_then(PatchMetadata::from_val),
                    patch_linux: v.get("patch_linux").and_then(PatchMetadata::from_val),
                },
            );
        }
        Some(Self { projects })
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum GameProject {
    Undertale,
    UndertaleYellow,
    RedAndYellow,
}

impl GameProject {
    pub const ALL: [GameProject; 3] = [
        GameProject::Undertale,
        GameProject::UndertaleYellow,
        GameProject::RedAndYellow,
    ];

    pub fn api_key(self) -> &'static str {
        match self {
            GameProject::Undertale => "ut-fr",
            GameProject::UndertaleYellow => "uty-fr",
            GameProject::RedAndYellow => "ry-fr",
        }
    }

    pub fn title(self) -> &'static str {
        match self {
            GameProject::Undertale => "UNDERTALE",
            GameProject::UndertaleYellow => "UNDERTALE YELLOW",
            GameProject::RedAndYellow => "UNDERTALE RED & YELLOW",
        }
    }

    pub fn fallback_version(self) -> &'static str {
        match self {
            GameProject::Undertale => "1.8.0",
            GameProject::UndertaleYellow => "0.5.0",
            GameProject::RedAndYellow => "2.1.4",
        }
    }

    pub fn short_desc(self) -> &'static str {
        match self {
            GameProject::Undertale => {
                "Traduction non officielle d'Undertale (Steam v1.08), reprise d'après la Team Undertale-FR."
            }
            GameProject::UndertaleYellow => {
                "La préquelle complète sur Clover et la Justice, entièrement adaptée en français."
            }
            GameProject::RedAndYellow => {
                "La fusion avec Chara & Clover, traduite à 100 % avec 9 865 répliques, sprites & musiques."
            }
        }
    }

    pub fn dir_slug(self) -> &'static str {
        match self {
            GameProject::Undertale => "Undertale FR",
            GameProject::UndertaleYellow => "Undertale Yellow FR",
            GameProject::RedAndYellow => "Undertale Red & Yellow FR",
        }
    }

    pub fn supports_repack(self) -> bool {
        !matches!(self, GameProject::Undertale)
    }

    pub fn subtitle(self) -> &'static str {
        match self {
            GameProject::Undertale => "Version Française v1.8",
            GameProject::UndertaleYellow => "Traduction Intégrale FR",
            GameProject::RedAndYellow => "Traduction Intégrale FR",
        }
    }

    pub fn team(self) -> &'static str {
        match self {
            GameProject::Undertale => "Toby Fox • Équipe Undertale FR",
            GameProject::UndertaleYellow => "Arvix • Trad. & Dev FR",
            GameProject::RedAndYellow => "Anthan & Cronos • FR",
        }
    }

    pub fn accent(self) -> egui::Color32 {
        match self {
            GameProject::Undertale => egui::Color32::from_rgb(232, 62, 78),
            GameProject::UndertaleYellow => egui::Color32::from_rgb(238, 200, 82),
            GameProject::RedAndYellow => egui::Color32::from_rgb(235, 92, 92),
        }
    }

    pub fn exe_candidates(self) -> &'static [&'static str] {
        match self {
            GameProject::Undertale => &["UNDERTALE.exe", "undertale.exe"],
            GameProject::UndertaleYellow => &["Undertale Yellow.exe", "UndertaleYellow.exe"],
            GameProject::RedAndYellow => &[
                "Undertale Red and Yellow.exe",
                "UNDERTALE.exe",
                "undertale.exe",
            ],
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Step {
    MainSelection,
    Options,
    Patching,
    Success,
    Error,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SuccessKind {
    Installed,
    AlreadyUpToDate,
    Restored,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum InstallMode {
    ExistingDirectory,
    AutoRepack,
}

#[derive(Debug, Clone)]
pub struct LocalFrMarker {
    pub project: String,
    pub version: String,
    pub sha256: String,
}

impl LocalFrMarker {
    pub fn from_json(raw: &str) -> Option<Self> {
        let v = parse_json(raw).ok()?;
        Some(Self {
            project: v.get_str("project")?,
            version: v.get_str("version")?,
            sha256: v.get_str("sha256")?,
        })
    }

    pub fn to_json(&self) -> String {
        format!(
            "{{\n  \"project\": {},\n  \"version\": {},\n  \"sha256\": {}\n}}\n",
            escape_json_str(&self.project),
            escape_json_str(&self.version),
            escape_json_str(&self.sha256)
        )
    }
}

pub struct AppState {
    pub current_step: Step,
    pub selected_project: GameProject,
    pub install_mode: InstallMode,
    pub detected_games: HashMap<GameProject, Option<PathBuf>>,
    pub already_patched_projects: HashSet<GameProject>,
    pub custom_dir: String,
    pub auto_install_dir: String,
    pub manual_repack_path: Option<PathBuf>,
    pub backup_data: bool,
    pub create_shortcut: bool,
    pub is_patching: bool,
    pub is_restore_mode: bool,
    pub force_reinstall: bool,
    pub progress: f32,
    pub status_message: String,
    pub error_message: String,
    pub success_message: String,
    pub success_kind: SuccessKind,
    pub patched_version: String,
    pub final_game_dir: Option<PathBuf>,
    pub version_data: Option<VersionResponse>,
}

impl AppState {
    pub fn target_version_label(&self, project: GameProject) -> String {
        self.version_data
            .as_ref()
            .and_then(|v| v.projects.get(project.api_key()))
            .map(|p| p.version.clone())
            .unwrap_or_else(|| project.fallback_version().to_string())
    }
}

impl Default for AppState {
    fn default() -> Self {
        let detected = crate::detect::detect_all_games();
        let default_project = if detected.get(&GameProject::UndertaleYellow).and_then(|o| o.as_ref()).is_some() {
            GameProject::UndertaleYellow
        } else if detected.get(&GameProject::RedAndYellow).and_then(|o| o.as_ref()).is_some() {
            GameProject::RedAndYellow
        } else {
            GameProject::Undertale
        };

        let mut already_patched = HashSet::new();
        for &p in &GameProject::ALL {
            if let Some(Some(path)) = detected.get(&p) {
                if crate::detect::is_project_patched(p, path, None) {
                    already_patched.insert(p);
                }
            }
        }

        let initial_dir = detected
            .get(&default_project)
            .and_then(|o| o.as_ref())
            .map(|p| p.to_string_lossy().to_string())
            .unwrap_or_default();

        let auto_dir = crate::detect::get_default_install_dir(default_project)
            .to_string_lossy()
            .to_string();

        let mode = if initial_dir.is_empty() && default_project.supports_repack() {
            InstallMode::AutoRepack
        } else {
            InstallMode::ExistingDirectory
        };

        Self {
            current_step: Step::MainSelection,
            selected_project: default_project,
            install_mode: mode,
            detected_games: detected,
            already_patched_projects: already_patched,
            custom_dir: initial_dir,
            auto_install_dir: auto_dir,
            manual_repack_path: None,
            backup_data: true,
            create_shortcut: true,
            is_patching: false,
            is_restore_mode: false,
            force_reinstall: false,
            progress: 0.0,
            status_message: String::new(),
            error_message: String::new(),
            success_message: String::new(),
            success_kind: SuccessKind::Installed,
            patched_version: String::new(),
            final_game_dir: None,
            version_data: None,
        }
    }
}
