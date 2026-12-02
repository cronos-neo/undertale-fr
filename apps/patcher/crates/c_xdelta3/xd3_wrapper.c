#define _FILE_OFFSET_BITS 64
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include "xdelta3.h"

#ifdef _WIN32
#define COBJMACROS
#include <windows.h>
#include <shobjidl.h>
#include <objbase.h>
#include <shellapi.h>

static wchar_t* to_wide(const char* utf8) {
    if (!utf8) return NULL;
    int len = MultiByteToWideChar(CP_UTF8, 0, utf8, -1, NULL, 0);
    if (len <= 0) return NULL;
    wchar_t* out = (wchar_t*)malloc((size_t)len * sizeof(wchar_t));
    if (!out) return NULL;
    MultiByteToWideChar(CP_UTF8, 0, utf8, -1, out, len);
    return out;
}

static FILE* open_utf8(const char* path, const char* mode) {
    wchar_t* wpath = to_wide(path);
    wchar_t* wmode = to_wide(mode);
    FILE* f = NULL;
    if (wpath && wmode) {
        f = _wfopen(wpath, wmode);
    }
    free(wpath);
    free(wmode);
    return f;
}

static int seek64(FILE* f, uint64_t off) {
    return _fseeki64(f, (long long)off, SEEK_SET);
}

int win_create_shortcut(const char* lnk_path, const char* target_path, const char* work_dir, const char* icon_path, const char* desc) {
    HRESULT hr = CoInitializeEx(NULL, COINIT_APARTMENTTHREADED);
    int should_uninit = SUCCEEDED(hr);
    IShellLinkW* psl = NULL;
    IPersistFile* ppf = NULL;
    int ok = 0;

    hr = CoCreateInstance(&CLSID_ShellLink, NULL, CLSCTX_INPROC_SERVER, &IID_IShellLinkW, (void**)&psl);
    if (SUCCEEDED(hr) && psl) {
        wchar_t* wtarget = to_wide(target_path);
        wchar_t* wdir = to_wide(work_dir);
        wchar_t* wicon = to_wide(icon_path);
        wchar_t* wdesc = to_wide(desc);
        wchar_t* wlnk = to_wide(lnk_path);

        if (wtarget) IShellLinkW_SetPath(psl, wtarget);
        if (wdir && wdir[0]) IShellLinkW_SetWorkingDirectory(psl, wdir);
        if (wicon && wicon[0]) IShellLinkW_SetIconLocation(psl, wicon, 0);
        if (wdesc && wdesc[0]) IShellLinkW_SetDescription(psl, wdesc);

        hr = IShellLinkW_QueryInterface(psl, &IID_IPersistFile, (void**)&ppf);
        if (SUCCEEDED(hr) && ppf && wlnk) {
            if (SUCCEEDED(IPersistFile_Save(ppf, wlnk, TRUE))) {
                ok = 1;
            }
            IPersistFile_Release(ppf);
        }
        IShellLinkW_Release(psl);

        free(wtarget);
        free(wdir);
        free(wicon);
        free(wdesc);
        free(wlnk);
    }
    if (should_uninit) CoUninitialize();
    return ok ? 0 : -1;
}

int win_open_url(const char* url) {
    wchar_t* wurl = to_wide(url);
    if (!wurl) return -1;
    HINSTANCE res = ShellExecuteW(NULL, L"open", wurl, NULL, NULL, SW_SHOWNORMAL);
    free(wurl);
    return ((INT_PTR)res > 32) ? 0 : -1;
}
#else
static FILE* open_utf8(const char* path, const char* mode) {
    return fopen(path, mode);
}

static int seek64(FILE* f, uint64_t off) {
    return fseeko(f, (off_t)off, SEEK_SET);
}
#endif

static void set_err(char* buf, int len, const char* msg) {
    if (!buf || len <= 0) return;
    snprintf(buf, (size_t)len, "%s", msg ? msg : "xdelta3 error");
    buf[len - 1] = '\0';
}

#define XD3_WRAP_BLKSIZE (1U << 16)
#define XD3_WRAP_BUFSIZE (1U << 16)

int xd3_decode_file(const char* src_path, const char* patch_path, const char* out_path, char* err_buf, int err_len) {
    FILE* src_f = open_utf8(src_path, "rb");
    if (!src_f) {
        set_err(err_buf, err_len, "Impossible d'ouvrir le fichier source");
        return -1;
    }
    FILE* patch_f = open_utf8(patch_path, "rb");
    if (!patch_f) {
        fclose(src_f);
        set_err(err_buf, err_len, "Impossible d'ouvrir le fichier patch");
        return -2;
    }
    FILE* out_f = open_utf8(out_path, "wb");
    if (!out_f) {
        fclose(patch_f);
        fclose(src_f);
        set_err(err_buf, err_len, "Impossible de créer le fichier de sortie");
        return -3;
    }

    uint8_t* in_buf = (uint8_t*)malloc(XD3_WRAP_BUFSIZE);
    uint8_t* src_blk = (uint8_t*)malloc(XD3_WRAP_BLKSIZE);
    if (!in_buf || !src_blk) {
        free(in_buf);
        free(src_blk);
        fclose(out_f);
        fclose(patch_f);
        fclose(src_f);
        set_err(err_buf, err_len, "Mémoire insuffisante");
        return -4;
    }

    xd3_config config;
    xd3_stream stream;
    xd3_source source;
    memset(&config, 0, sizeof(config));
    memset(&stream, 0, sizeof(stream));
    memset(&source, 0, sizeof(source));

    xd3_init_config(&config, XD3_ADLER32);
    config.winsize = 1U << 20;

    int ret = xd3_config_stream(&stream, &config);
    if (ret != 0) {
        set_err(err_buf, err_len, stream.msg ? stream.msg : "xd3_config_stream failed");
        goto cleanup_fail;
    }

    source.blksize = XD3_WRAP_BLKSIZE;
    source.curblk = NULL;
    source.curblkno = 0;
    source.onblk = 0;
    source.ioh = src_f;

    ret = xd3_set_source(&stream, &source);
    if (ret != 0) {
        set_err(err_buf, err_len, stream.msg ? stream.msg : "xd3_set_source failed");
        goto cleanup_stream;
    }

    int flushed = 0;
    for (;;) {
        size_t n = fread(in_buf, 1, XD3_WRAP_BUFSIZE, patch_f);
        if (n < XD3_WRAP_BUFSIZE) {
            if (ferror(patch_f)) {
                set_err(err_buf, err_len, "Erreur de lecture du patch");
                goto cleanup_stream;
            }
            if (feof(patch_f)) {
                xd3_set_flags(&stream, XD3_FLUSH | stream.flags);
                flushed = 1;
            }
        }
        xd3_avail_input(&stream, in_buf, (usize_t)n);

    process_more:
        ret = xd3_decode_input(&stream);
        switch (ret) {
            case XD3_INPUT:
                if (flushed) {
                    goto done_decoding;
                }
                continue;
            case XD3_OUTPUT:
                if (stream.avail_out > 0) {
                    if (fwrite(stream.next_out, 1, stream.avail_out, out_f) != stream.avail_out) {
                        set_err(err_buf, err_len, "Erreur d'écriture du fichier patché");
                        goto cleanup_stream;
                    }
                }
                xd3_consume_output(&stream);
                goto process_more;
            case XD3_GETSRCBLK: {
                uint64_t offset = (uint64_t)source.getblkno * (uint64_t)source.blksize;
                if (seek64(src_f, offset) != 0) {
                    set_err(err_buf, err_len, "Erreur de recherche dans le fichier source");
                    goto cleanup_stream;
                }
                size_t sn = fread(src_blk, 1, source.blksize, src_f);
                if (ferror(src_f)) {
                    set_err(err_buf, err_len, "Erreur de lecture du fichier source");
                    goto cleanup_stream;
                }
                source.curblk = src_blk;
                source.curblkno = source.getblkno;
                source.onblk = (usize_t)sn;
                goto process_more;
            }
            case XD3_GOTHEADER:
            case XD3_WINSTART:
            case XD3_WINFINISH:
                goto process_more;
            default:
                set_err(err_buf, err_len, stream.msg ? stream.msg : "Erreur de décodage xdelta3");
                goto cleanup_stream;
        }
    }

done_decoding:
    if (xd3_close_stream(&stream) != 0) {
        set_err(err_buf, err_len, stream.msg ? stream.msg : "Flux xdelta3 incomplet");
        goto cleanup_stream;
    }

    xd3_free_stream(&stream);
    free(in_buf);
    free(src_blk);
    fclose(out_f);
    fclose(patch_f);
    fclose(src_f);
    return 0;

cleanup_stream:
    xd3_free_stream(&stream);
cleanup_fail:
    free(in_buf);
    free(src_blk);
    fclose(out_f);
    fclose(patch_f);
    fclose(src_f);
    return -1;
}
