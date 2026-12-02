#ifndef _XDELTA3_H_
#define _XDELTA3_H_
#define _POSIX_SOURCE
#define _ISOC99_SOURCE
#define _C99_SOURCE
#if HAVE_CONFIG_H
#include "config.h"
#endif
#include <errno.h>
#include <stdarg.h>
#include <stddef.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/types.h>
#ifndef XD3_DEFAULT_WINSIZE
#define XD3_DEFAULT_WINSIZE (1U << 23)
#endif
#ifndef XD3_DEFAULT_SRCWINSZ
#define XD3_DEFAULT_SRCWINSZ (1U << 26)
#endif
#ifndef XD3_ALLOCSIZE
#define XD3_ALLOCSIZE (1U<<14)
#endif
#ifndef XD3_HARDMAXWINSIZE
#define XD3_HARDMAXWINSIZE (1U<<24)
#endif
#ifndef XD3_DEFAULT_IOPT_SIZE
#define XD3_DEFAULT_IOPT_SIZE    (1U<<15)
#endif
#ifndef XD3_DEFAULT_SPREVSZ
#define XD3_DEFAULT_SPREVSZ (1U<<18)
#endif
#ifndef XD3_DEFAULT_LEVEL
#define XD3_DEFAULT_LEVEL 3
#endif
#ifndef XD3_DEFAULT_SECONDARY_LEVEL
#define XD3_DEFAULT_SECONDARY_LEVEL 6
#endif
#ifndef XD3_USE_LARGEFILE64
#define XD3_USE_LARGEFILE64 1
#endif
#ifndef _WIN32
#include <stdint.h>
#else
#define WIN32_LEAN_AND_MEAN
#ifndef WINVER
#if XD3_USE_LARGEFILE64
#define WINVER		0x0500
#define _WIN32_WINNT	0x0500
#else
#define WINVER		0x0400
#define _WIN32_WINNT	0x0400
#endif
#endif
#include <windows.h>
#ifdef _MSC_VER
typedef signed int     ssize_t;
#if _MSC_VER < 1600
typedef unsigned char  uint8_t;
typedef unsigned short uint16_t;
typedef unsigned long  uint32_t;
typedef ULONGLONG      uint64_t;
#else
#include <stdint.h>
#endif
#else
#include <stdint.h>
#endif
#endif
typedef uint32_t usize_t;
#if XD3_USE_LARGEFILE64
#define __USE_FILE_OFFSET64 1
#ifndef _LARGEFILE_SOURCE
#define _LARGEFILE_SOURCE
#endif
#ifndef _FILE_OFFSET_BITS
#define _FILE_OFFSET_BITS 64
#endif
#if defined(_WIN32)
typedef uint64_t xoff_t;
#define Q "I64"
#elif SIZEOF_UNSIGNED_LONG == 8
typedef unsigned long xoff_t;
#define Q "l"
#elif SIZEOF_SIZE_T == 8
typedef size_t xoff_t;
#define Q "z"
#elif SIZEOF_UNSIGNED_LONG_LONG == 8
typedef unsigned long long xoff_t;
#define Q "ll"
#endif
#define SIZEOF_XOFF_T 8
#else
#if SIZEOF_UNSIGNED_INT == 4
typedef unsigned int xoff_t;
#elif SIZEOF_UNSIGNED_LONG == 4
typedef unsigned long xoff_t;
#else
typedef uint32_t xoff_t;
#endif
#define SIZEOF_XOFF_T 4
#define Q
#endif
#define SIZEOF_USIZE_T 4
#if SIZEOF_SIZE_T == 4
#define Z "z"
#elif SIZEOF_SIZE_T == 8
#ifdef _WIN32
#define Z "I64"
#else
#define Z "z"
#endif
#else
#error Bad configure script
#endif
#define USE_UINT32 (SIZEOF_USIZE_T == 4 || \
		    SIZEOF_XOFF_T == 4 || REGRESSION_TEST)
#define USE_UINT64 (SIZEOF_USIZE_T == 8 || \
		    SIZEOF_XOFF_T == 8 || REGRESSION_TEST)
#ifndef UNALIGNED_OK
#ifdef HAVE_ALIGNED_ACCESS_REQUIRED
#define UNALIGNED_OK 0
#else
#define UNALIGNED_OK 1
#endif
#endif
#ifndef XD3_ENCODER
#define XD3_ENCODER 1
#endif
#ifndef EXIT_FAILURE
#define EXIT_FAILURE 1
#endif
#ifndef REGRESSION_TEST
#define REGRESSION_TEST 0
#endif
#ifndef XD3_DEBUG
#define XD3_DEBUG 0
#endif
#ifndef PYTHON_MODULE
#define PYTHON_MODULE 0
#endif
#ifndef SWIG_MODULE
#define SWIG_MODULE 0
#endif
#ifndef XD3_BUILD_SLOW
#define XD3_BUILD_SLOW 1
#endif
#ifndef XD3_BUILD_FAST
#define XD3_BUILD_FAST 1
#endif
#ifndef XD3_BUILD_FASTER
#define XD3_BUILD_FASTER 1
#endif
#ifndef XD3_BUILD_FASTEST
#define XD3_BUILD_FASTEST 1
#endif
#ifndef XD3_BUILD_SOFT
#define XD3_BUILD_SOFT 1
#endif
#ifndef XD3_BUILD_DEFAULT
#define XD3_BUILD_DEFAULT 1
#endif
#define DP   fprintf
#define RINT stderr,
typedef struct _xd3_stream             xd3_stream;
typedef struct _xd3_source             xd3_source;
typedef struct _xd3_hash_cfg           xd3_hash_cfg;
typedef struct _xd3_smatcher           xd3_smatcher;
typedef struct _xd3_rinst              xd3_rinst;
typedef struct _xd3_dinst              xd3_dinst;
typedef struct _xd3_hinst              xd3_hinst;
typedef struct _xd3_winst              xd3_winst;
typedef struct _xd3_rpage              xd3_rpage;
typedef struct _xd3_addr_cache         xd3_addr_cache;
typedef struct _xd3_output             xd3_output;
typedef struct _xd3_desect             xd3_desect;
typedef struct _xd3_iopt_buflist       xd3_iopt_buflist;
typedef struct _xd3_rlist              xd3_rlist;
typedef struct _xd3_sec_type           xd3_sec_type;
typedef struct _xd3_sec_cfg            xd3_sec_cfg;
typedef struct _xd3_sec_stream         xd3_sec_stream;
typedef struct _xd3_config             xd3_config;
typedef struct _xd3_code_table_desc    xd3_code_table_desc;
typedef struct _xd3_code_table_sizes   xd3_code_table_sizes;
typedef struct _xd3_slist              xd3_slist;
typedef struct _xd3_whole_state        xd3_whole_state;
typedef struct _xd3_wininfo            xd3_wininfo;
typedef void*  (xd3_alloc_func)    (void       *opaque,
				    size_t      items,
				    usize_t     size);
typedef void   (xd3_free_func)     (void       *opaque,
				    void       *address);
typedef int    (xd3_getblk_func)   (xd3_stream *stream,
				    xd3_source *source,
				    xoff_t      blkno);
typedef const xd3_dinst* (xd3_code_table_func) (void);
typedef int              (xd3_comp_table_func) (xd3_stream *stream,
						const uint8_t **data,
						usize_t *size);
#define XD3_ASSERT(x) (void)0
#define xd3_max(x,y) ((x) < (y) ? (y) : (x))
#define xd3_min(x,y) ((x) < (y) ? (x) : (y))
typedef enum {
  XD3_INPUT     = -17703,
  XD3_OUTPUT    = -17704,
  XD3_GETSRCBLK = -17705,
  XD3_GOTHEADER = -17706,
  XD3_WINSTART  = -17707,
  XD3_WINFINISH  = -17708,
  XD3_TOOFARBACK = -17709,
  XD3_INTERNAL   = -17710,
  XD3_INVALID    = -17711,
  XD3_INVALID_INPUT = -17712,
  XD3_NOSECOND    = -17713,
  XD3_UNIMPLEMENTED = -17714
} xd3_rvalues;
typedef enum
{
  XD3_JUST_HDR       = (1 << 1),
  XD3_SKIP_WINDOW    = (1 << 2),
  XD3_SKIP_EMIT      = (1 << 3),
  XD3_FLUSH          = (1 << 4),
  XD3_SEC_DJW        = (1 << 5),
  XD3_SEC_FGK        = (1 << 6),
  XD3_SEC_LZMA       = (1 << 24),
  XD3_SEC_TYPE       = (XD3_SEC_DJW | XD3_SEC_FGK | XD3_SEC_LZMA),
  XD3_SEC_NODATA     = (1 << 7),
  XD3_SEC_NOINST     = (1 << 8),
  XD3_SEC_NOADDR     = (1 << 9),
  XD3_SEC_NOALL      = (XD3_SEC_NODATA | XD3_SEC_NOINST | XD3_SEC_NOADDR),
  XD3_ADLER32        = (1 << 10),
  XD3_ADLER32_NOVER  = (1 << 11),
  XD3_NOCOMPRESS     = (1 << 13),
  XD3_BEGREEDY       = (1 << 14),
  XD3_ADLER32_RECODE = (1 << 15),
  XD3_COMPLEVEL_SHIFT = 20,
  XD3_COMPLEVEL_MASK = (0xF << XD3_COMPLEVEL_SHIFT),
  XD3_COMPLEVEL_1 = (1 << XD3_COMPLEVEL_SHIFT),
  XD3_COMPLEVEL_2 = (2 << XD3_COMPLEVEL_SHIFT),
  XD3_COMPLEVEL_3 = (3 << XD3_COMPLEVEL_SHIFT),
  XD3_COMPLEVEL_6 = (6 << XD3_COMPLEVEL_SHIFT),
  XD3_COMPLEVEL_9 = (9 << XD3_COMPLEVEL_SHIFT)
} xd3_flags;
typedef enum
{
  XD3_SMATCH_DEFAULT = 0,
  XD3_SMATCH_SLOW    = 1,
  XD3_SMATCH_FAST    = 2,
  XD3_SMATCH_FASTER  = 3,
  XD3_SMATCH_FASTEST = 4,
  XD3_SMATCH_SOFT    = 5
} xd3_smatch_cfg;
typedef enum {
  MATCH_TARGET    = 0,
  MATCH_BACKWARD  = 1,
  MATCH_FORWARD   = 2,
  MATCH_SEARCHING = 3
} xd3_match_state;
typedef enum {
  ENC_INIT      = 0,
  ENC_INPUT     = 1,
  ENC_SEARCH    = 2,
  ENC_INSTR     = 3,
  ENC_FLUSH     = 4,
  ENC_POSTOUT   = 5,
  ENC_POSTWIN   = 6,
  ENC_ABORTED   = 7
} xd3_encode_state;
typedef enum {
  DEC_VCHEAD   = 0,
  DEC_HDRIND   = 1,
  DEC_SECONDID = 2,
  DEC_TABLEN   = 3,
  DEC_NEAR     = 4,
  DEC_SAME     = 5,
  DEC_TABDAT   = 6,
  DEC_APPLEN   = 7,
  DEC_APPDAT   = 8,
  DEC_WININD   = 9,
  DEC_CPYLEN   = 10,
  DEC_CPYOFF   = 11,
  DEC_ENCLEN   = 12,
  DEC_TGTLEN   = 13,
  DEC_DELIND   = 14,
  DEC_DATALEN  = 15,
  DEC_INSTLEN  = 16,
  DEC_ADDRLEN  = 17,
  DEC_CKSUM    = 18,
  DEC_DATA     = 19,
  DEC_INST     = 20,
  DEC_ADDR     = 21,
  DEC_EMIT     = 22,
  DEC_FINISH   = 23,
  DEC_ABORTED  = 24
} xd3_decode_state;
struct _xd3_rlist
{
  xd3_rlist  *next;
  xd3_rlist  *prev;
};
struct _xd3_rinst
{
  uint8_t     type;
  uint8_t     xtra;
  uint8_t     code1;
  uint8_t     code2;
  usize_t      pos;
  usize_t      size;
  xoff_t      addr;
  xd3_rlist   link;
};
struct _xd3_dinst
{
  uint8_t     type1;
  uint8_t     size1;
  uint8_t     type2;
  uint8_t     size2;
};
struct _xd3_hinst
{
  uint8_t     type;
  uint32_t    size;
  uint32_t    addr;
};
struct _xd3_winst
{
  uint8_t type;
  uint8_t mode;
  usize_t size;
  xoff_t  addr;
  xoff_t  position;
};
struct _xd3_output
{
  uint8_t    *base;
  usize_t     next;
  usize_t     avail;
  xd3_output *next_page;
};
struct _xd3_desect
{
  const uint8_t *buf;
  const uint8_t *buf_max;
  uint32_t       size;
  usize_t        pos;
  uint8_t       *copied1;
  usize_t        alloc1;
  uint8_t       *copied2;
  usize_t        alloc2;
};
struct _xd3_addr_cache
{
  usize_t  s_near;
  usize_t  s_same;
  usize_t  next_slot;
  usize_t *near_array;
  usize_t *same_array;
};
struct _xd3_iopt_buflist
{
  xd3_rinst *buffer;
  xd3_iopt_buflist *next;
};
struct _xd3_smatcher
{
  const char        *name;
  int             (*string_match) (xd3_stream  *stream);
  usize_t            large_look;
  usize_t            large_step;
  usize_t            small_look;
  usize_t            small_chain;
  usize_t            small_lchain;
  usize_t            max_lazy;
  usize_t            long_enough;
};
struct _xd3_hash_cfg
{
  usize_t           size;
  usize_t           shift;
  usize_t           mask;
};
struct _xd3_slist
{
  usize_t     last_pos;
};
struct _xd3_wininfo {
  xoff_t offset;
  usize_t length;
  uint32_t adler32;
};
struct _xd3_whole_state {
  usize_t addslen;
  uint8_t *adds;
  usize_t  adds_alloc;
  usize_t instlen;
  xd3_winst *inst;
  usize_t  inst_alloc;
  usize_t wininfolen;
  xd3_wininfo *wininfo;
  usize_t wininfo_alloc;
  xoff_t length;
};
struct _xd3_sec_cfg
{
  int                data_type;
  usize_t            ngroups;
  usize_t            sector_size;
  int                inefficient;
};
struct _xd3_config
{
  usize_t             winsize;
  usize_t             sprevsz;
  usize_t             iopt_size;
  xd3_getblk_func   *getblk;
  xd3_alloc_func    *alloc;
  xd3_free_func     *freef;
  void              *opaque;
  int                flags;
  xd3_sec_cfg       sec_data;
  xd3_sec_cfg       sec_inst;
  xd3_sec_cfg       sec_addr;
  xd3_smatch_cfg     smatch_cfg;
  xd3_smatcher       smatcher_soft;
};
struct _xd3_source
{
  usize_t             blksize;
  const char         *name;
  void               *ioh;
  xoff_t              max_winsize;
  xoff_t              curblkno;
  usize_t             onblk;
  const uint8_t      *curblk;
  usize_t             srclen;
  xoff_t              srcbase;
  int                 shiftby;
  int                 maskby;
  xoff_t              cpyoff_blocks;
  usize_t             cpyoff_blkoff;
  xoff_t              getblkno;
  xoff_t              max_blkno;
  usize_t             onlastblk;
  int                 eof_known;
};
struct _xd3_stream
{
  const uint8_t    *next_in;
  usize_t           avail_in;
  xoff_t            total_in;
  uint8_t          *next_out;
  usize_t           avail_out;
  usize_t           space_out;
  xoff_t            current_window;
  xoff_t            total_out;
  const char       *msg;
  xd3_source       *src;
  usize_t           winsize;
  usize_t           sprevsz;
  usize_t           sprevmask;
  usize_t           iopt_size;
  usize_t           iopt_unlimited;
  xd3_getblk_func  *getblk;
  xd3_alloc_func   *alloc;
  xd3_free_func    *free;
  void*             opaque;
  int               flags;
  xd3_sec_cfg       sec_data;
  xd3_sec_cfg       sec_inst;
  xd3_sec_cfg       sec_addr;
  xd3_smatcher      smatcher;
  usize_t           *large_table;
  xd3_hash_cfg       large_hash;
  usize_t           *small_table;
  xd3_slist         *small_prev;
  int                small_reset;
  xd3_hash_cfg       small_hash;
  xd3_addr_cache     acache;
  xd3_encode_state   enc_state;
  usize_t            taroff;
  usize_t            input_position;
  usize_t            min_match;
  usize_t            unencoded_offset;
  int                srcwin_decided;
  int                srcwin_decided_early;
  xoff_t             srcwin_cksum_pos;
  xd3_match_state    match_state;
  xoff_t             match_srcpos;
  xoff_t             match_last_srcpos;
  xoff_t             match_minaddr;
  xoff_t             match_maxaddr;
  usize_t            match_back;
  usize_t            match_maxback;
  usize_t            match_fwd;
  usize_t            match_maxfwd;
  xoff_t             maxsrcaddr;
  uint8_t          *buf_in;
  usize_t           buf_avail;
  const uint8_t    *buf_leftover;
  usize_t            buf_leftavail;
  xd3_output       *enc_current;
  xd3_output       *enc_free;
  xd3_output       *enc_heads[4];
  xd3_output       *enc_tails[4];
  uint32_t          recode_adler32;
  xd3_rlist         iopt_used;
  xd3_rlist         iopt_free;
  xd3_rinst        *iout;
  xd3_iopt_buflist *iopt_alloc;
  const uint8_t    *enc_appheader;
  usize_t            enc_appheadsz;
  xd3_decode_state  dec_state;
  usize_t           dec_hdr_ind;
  usize_t           dec_win_ind;
  usize_t           dec_del_ind;
  uint8_t           dec_magic[4];
  usize_t           dec_magicbytes;
  usize_t           dec_secondid;
  uint32_t          dec_codetblsz;
  uint8_t          *dec_codetbl;
  usize_t           dec_codetblbytes;
  uint32_t          dec_appheadsz;
  uint8_t          *dec_appheader;
  usize_t           dec_appheadbytes;
  usize_t            dec_cksumbytes;
  uint8_t           dec_cksum[4];
  uint32_t          dec_adler32;
  uint32_t           dec_cpylen;
  xoff_t             dec_cpyoff;
  uint32_t           dec_enclen;
  uint32_t           dec_tgtlen;
#if USE_UINT64
  uint64_t          dec_64part;
#endif
#if USE_UINT32
  uint32_t          dec_32part;
#endif
  xoff_t            dec_winstart;
  xoff_t            dec_window_count;
  usize_t            dec_winbytes;
  usize_t            dec_hdrsize;
  const uint8_t    *dec_tgtaddrbase;
  const uint8_t    *dec_cpyaddrbase;
  usize_t            dec_position;
  usize_t            dec_maxpos;
  xd3_hinst         dec_current1;
  xd3_hinst         dec_current2;
  uint8_t          *dec_buffer;
  uint8_t          *dec_lastwin;
  usize_t            dec_lastlen;
  xoff_t            dec_laststart;
  usize_t            dec_lastspace;
  xd3_desect        inst_sect;
  xd3_desect        addr_sect;
  xd3_desect        data_sect;
  xd3_code_table_func       *code_table_func;
  xd3_comp_table_func       *comp_table_func;
  const xd3_dinst           *code_table;
  const xd3_code_table_desc *code_table_desc;
  xd3_dinst                 *code_table_alloc;
  const xd3_sec_type *sec_type;
  xd3_sec_stream     *sec_stream_d;
  xd3_sec_stream     *sec_stream_i;
  xd3_sec_stream     *sec_stream_a;
  xd3_whole_state     whole_target;
  xoff_t            n_scpy;
  xoff_t            n_tcpy;
  xoff_t            n_add;
  xoff_t            n_run;
  xoff_t            l_scpy;
  xoff_t            l_tcpy;
  xoff_t            l_add;
  xoff_t            l_run;
  usize_t           i_slots_used;
};
int     xd3_encode_memory (const uint8_t *input,
			   usize_t        input_size,
			   const uint8_t *source,
			   usize_t        source_size,
			   uint8_t       *output_buffer,
			   usize_t       *output_size,
			   usize_t        avail_output,
			   int            flags);
int     xd3_decode_memory (const uint8_t *input,
			   usize_t        input_size,
			   const uint8_t *source,
			   usize_t        source_size,
			   uint8_t       *output_buf,
			   usize_t       *output_size,
			   usize_t        avail_output,
			   int            flags);
int     xd3_encode_stream (xd3_stream    *stream,
			   const uint8_t *input,
			   usize_t         input_size,
			   uint8_t       *output,
			   usize_t        *output_size,
			   usize_t         avail_output);
int     xd3_decode_stream (xd3_stream    *stream,
			   const uint8_t *input,
			   usize_t        input_size,
			   uint8_t       *output,
			   usize_t       *output_size,
			   usize_t        avail_size);
int     xd3_decode_input  (xd3_stream    *stream);
int     xd3_encode_input  (xd3_stream    *stream);
int     xd3_config_stream (xd3_stream    *stream,
			   xd3_config    *config);
int     xd3_close_stream (xd3_stream    *stream);
void    xd3_abort_stream (xd3_stream    *stream);
void    xd3_free_stream   (xd3_stream    *stream);
int     xd3_set_source    (xd3_stream    *stream,
			   xd3_source    *source);
int     xd3_set_source_and_size (xd3_stream    *stream,
				 xd3_source    *source,
				 xoff_t         source_size);
void    xd3_set_appheader (xd3_stream    *stream,
			   const uint8_t *data,
			   usize_t        size);
int     xd3_get_appheader (xd3_stream     *stream,
			   uint8_t       **data,
			   usize_t        *size);
int xd3_encode_init_partial (xd3_stream *stream);
void xd3_init_cache (xd3_addr_cache* acache);
int xd3_found_match (xd3_stream *stream,
		     usize_t pos, usize_t size,
		     xoff_t addr, int is_source);
const char* xd3_strerror (int ret);
static inline
void    xd3_init_config (xd3_config *config,
			 int         flags)
{
  memset (config, 0, sizeof (*config));
  config->flags = flags;
}
static inline
void    xd3_avail_input  (xd3_stream    *stream,
			  const uint8_t *idata,
			  usize_t         isize)
{
  XD3_ASSERT (idata != NULL || isize == 0);
  stream->next_in  = idata;
  stream->avail_in = isize;
}
static inline
void xd3_consume_output (xd3_stream  *stream)
{
  stream->avail_out  = 0;
}
static inline
int xd3_encoder_used_source (xd3_stream *stream) {
  return stream->src != NULL && stream->src->srclen > 0;
}
static inline
xoff_t xd3_encoder_srcbase (xd3_stream *stream) {
  return stream->src->srcbase;
}
static inline
usize_t xd3_encoder_srclen (xd3_stream *stream) {
  return stream->src->srclen;
}
static inline
void xd3_set_flags (xd3_stream *stream, int flags)
{
  XD3_ASSERT(((flags ^ stream->flags) & ~(XD3_FLUSH | XD3_SKIP_WINDOW)) == 0);
  stream->flags = flags;
}
static inline
const char* xd3_errstring (xd3_stream  *stream)
{
  return stream->msg ? stream->msg : "";
}
static inline
void xd3_blksize_div (const xoff_t offset,
		      const xd3_source *source,
		      xoff_t *blkno,
		      usize_t *blkoff) {
  *blkno = (xoff_t) (offset >> source->shiftby);
  *blkoff = (usize_t) (offset & source->maskby);
  XD3_ASSERT (*blkoff < source->blksize);
}
static inline
void xd3_blksize_add (xoff_t *blkno,
		      usize_t *blkoff,
		      const xd3_source *source,
		      const usize_t add)
{
  usize_t blkdiff;
  *blkoff += add;
  blkdiff = *blkoff >> source->shiftby;
  if (blkdiff)
    {
      *blkno += blkdiff;
      *blkoff &= source->maskby;
    }
  XD3_ASSERT (*blkoff < source->blksize);
}
#define XD3_NOOP 0U
#define XD3_ADD 1U
#define  XD3_RUN 2U
#define  XD3_CPY 3U
#define IF_DEBUG(x)
#if XD3_DEBUG > 1
#define IF_DEBUG1(x) x
#else
#define IF_DEBUG1(x)
#endif
#if XD3_DEBUG > 2
#define IF_DEBUG2(x) x
#else
#define IF_DEBUG2(x)
#endif
#define SIZEOF_ARRAY(x) (sizeof(x) / sizeof(x[0]))
#endif
