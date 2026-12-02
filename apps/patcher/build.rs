fn main() {
    println!("cargo:rerun-if-changed=crates/c_xdelta3/xdelta3.c");
    println!("cargo:rerun-if-changed=crates/c_xdelta3/xd3_wrapper.c");
    println!("cargo:rerun-if-changed=assets/icon.ico");

    let target_os = std::env::var("CARGO_CFG_TARGET_OS").unwrap_or_default();
    let ptr_width = std::env::var("CARGO_CFG_TARGET_POINTER_WIDTH").unwrap_or_else(|_| "64".into());

    let mut build = cc::Build::new();
    build
        .file("crates/c_xdelta3/xdelta3.c")
        .file("crates/c_xdelta3/xd3_wrapper.c")
        .include("crates/c_xdelta3")
        .define("XD3_ENCODER", "0")
        .define("SECONDARY_DJW", "1")
        .define("SECONDARY_FGK", "1")
        .define("SECONDARY_LZMA", "1")
        .define("EXTERNAL_COMPRESSION", "0")
        .define("XD3_USE_LARGEFILE64", "1")
        .define("SIZEOF_SIZE_T", if ptr_width == "64" { "8" } else { "4" })
        .define("SIZEOF_UNSIGNED_LONG_LONG", "8")
        .warnings(false);

    if target_os == "windows" {
        if std::env::var("CARGO_CFG_TARGET_ENV").as_deref() == Ok("msvc") {
            build.flag_if_supported("/O1");
        } else {
            build.flag_if_supported("-Os").flag_if_supported("-fno-unwind-tables");
        }
    } else {
        build
            .flag_if_supported("-Os")
            .flag_if_supported("-fno-unwind-tables")
            .flag_if_supported("-fno-asynchronous-unwind-tables")
            .flag_if_supported("-ffunction-sections")
            .flag_if_supported("-fdata-sections");
    }

    if let Ok(lzma_inc) = std::env::var("DEP_LZMA_INCLUDE") {
        build.include(lzma_inc);
    }

    if target_os == "windows" {
        build.define("XD3_WIN32", "1");
        build.define("LZMA_API_STATIC", "1");
        build.define("_CRT_SECURE_NO_WARNINGS", "1");
    }

    build.compile("xdelta3_dec");

    if target_os == "windows" {
        println!("cargo:rustc-link-lib=ole32");
        println!("cargo:rustc-link-lib=uuid");
        println!("cargo:rustc-link-lib=shell32");

        let mut res = winres::WindowsResource::new();
        res.set_icon("assets/icon.ico");
        res.set("ProductName", "Undertale Trilogy Patcher");
        res.set("FileDescription", "Patcher officiel de traduction francaise pour la trilogie Undertale");
        res.set("CompanyName", "Team Undertale FR");
        res.set("LegalCopyright", "Cronos, Anthan, Team Undertale FR");
        res.set("OriginalFilename", "Undertale-Trilogy-Patcher.exe");
        res.set_manifest(
            r#"<assembly xmlns="urn:schemas-microsoft-com:asm.v1" manifestVersion="1.0">
  <assemblyIdentity version="1.0.0.0" processorArchitecture="*" name="TeamUndertaleFR.TrilogyPatcher" type="win32"/>
  <description>Undertale Trilogy Patcher</description>
  <trustInfo xmlns="urn:schemas-microsoft-com:asm.v3">
    <security>
      <requestedPrivileges>
        <requestedExecutionLevel level="asInvoker" uiAccess="false"/>
      </requestedPrivileges>
    </security>
  </trustInfo>
  <compatibility xmlns="urn:schemas-microsoft-com:compatibility.v1">
    <application>
      <supportedOS Id="{8e0f7a12-bfb3-4fe8-b9a5-48fd50a15a9a}"/>
      <supportedOS Id="{1f676c76-80e1-4239-95bb-83d0f6d0da78}"/>
    </application>
  </compatibility>
</assembly>"#,
        );
        let _ = res.compile();
    }
}
