// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

package web

import (
	"bytes"
	"fmt"
	"html"
	"net/http"
	"os"
	"path"
	"path/filepath"
	"strings"
)

const (
	startMarker = "<!--meta-->"
	endMarker   = "<!--/meta-->"
	siteName    = "SpaceFlyover"
)

type lang struct {
	code, html, og string
}

var langs = []lang{
	{"en", "en", "en_US"},
	{"tw", "zh-Hant-TW", "zh_TW"},
	{"cn", "zh-Hans-CN", "zh_CN"},
}

type page struct{ title, desc string }

type entry struct {
	path, scale, image string
	text               map[string]page
}

var intro = map[string]string{
	"en": "SpaceFlyover is a free 3D map of space, from Earth's satellites to the edge of the observable universe.",
	"tw": "SpaceFlyover 是免費的 3D 宇宙地圖。從地球的衛星一路看到可觀測宇宙。",
	"cn": "SpaceFlyover 是免费的 3D 宇宙地图。从地球的卫星一路看到可观测宇宙。",
}

func describe(code, lead string) string {
	end := "。"
	if code == "en" {
		end = ". "
	}
	return lead + end + intro[code]
}

func scaleEntry(id string, en, tw, cn [2]string) entry {
	return entry{"/", id, id, map[string]page{
		"en": {en[0] + " · " + siteName, describe("en", en[1])},
		"tw": {tw[0] + "｜" + siteName, describe("tw", tw[1])},
		"cn": {cn[0] + "｜" + siteName, describe("cn", cn[1])},
	}}
}

var entries = []entry{
	{"/", "", "earth", map[string]page{
		"en": {"SpaceFlyover · Satellites, planets and galaxies in 3D", describe("en", "Watch thousands of satellites circle Earth, live")},
		"tw": {"SpaceFlyover · 3D 衛星、行星和星系地圖", describe("tw", "即時看上萬顆衛星繞著地球轉")},
		"cn": {"SpaceFlyover · 3D 卫星、行星和星系地图", describe("cn", "实时看上万颗卫星绕着地球转")},
	}},
	{"/stats", "", "earth", map[string]page{
		"en": {"Satellite statistics · SpaceFlyover", describe("en", "See how many satellites each country has and how many launch each year")},
		"tw": {"衛星統計｜SpaceFlyover", describe("tw", "看各國有多少衛星，每年又發射多少")},
		"cn": {"卫星统计｜SpaceFlyover", describe("cn", "看各国有多少卫星，每年又发射多少")},
	}},
	{"/about", "", "earth", map[string]page{
		"en": {"About · SpaceFlyover", intro["en"]},
		"tw": {"關於｜SpaceFlyover", intro["tw"]},
		"cn": {"关于｜SpaceFlyover", intro["cn"]},
	}},
	{"/privacy", "", "earth", map[string]page{
		"en": {"Privacy Policy · SpaceFlyover", describe("en", "No account, no ads and no tracking cookies")},
		"tw": {"隱私權政策｜SpaceFlyover", describe("tw", "不需要帳號，沒有廣告，也沒有追蹤用的 Cookie")},
		"cn": {"隐私政策｜SpaceFlyover", describe("cn", "不需要账号，没有广告，也没有追踪用的 Cookie")},
	}},
	{"/terms", "", "earth", map[string]page{
		"en": {"Terms of Use · SpaceFlyover", describe("en", "Terms for using SpaceFlyover and sharing screenshots")},
		"tw": {"使用條款｜SpaceFlyover", describe("tw", "使用 SpaceFlyover 和分享截圖的規則")},
		"cn": {"使用条款｜SpaceFlyover", describe("cn", "使用 SpaceFlyover 和分享截图的规则")},
	}},
	scaleEntry("sky",
		[2]string{"Traditional sky", "See the lunar mansions and constellations above Taiwan right now"},
		[2]string{"傳統星空", "看臺灣現在頭頂的星宿和星座"},
		[2]string{"传统星空", "看台湾现在头顶的星宿和星座"}),
	scaleEntry("solar",
		[2]string{"Solar System", "Compare the sizes and distances of the planets in 3D"},
		[2]string{"太陽系", "在 3D 太陽系裡比較行星的大小和距離"},
		[2]string{"太阳系", "在 3D 太阳系里比较行星的大小和距离"}),
	scaleEntry("stars",
		[2]string{"Nearby stars", "Find the stars closest to the Sun on a 3D map"},
		[2]string{"近鄰恆星", "在 3D 地圖上找到離太陽最近的恆星"},
		[2]string{"近邻恒星", "在 3D 地图上找到离太阳最近的恒星"}),
	scaleEntry("galaxy",
		[2]string{"Milky Way", "See where the Sun sits in the Milky Way"},
		[2]string{"銀河系", "看太陽在銀河系的哪個位置"},
		[2]string{"银河系", "看太阳在银河系的哪个位置"}),
	scaleEntry("group",
		[2]string{"Local Group", "Watch the Milky Way and Andromeda collide"},
		[2]string{"本星系群", "看銀河系和仙女座星系相撞"},
		[2]string{"本星系群", "看银河系和仙女座星系相撞"}),
	scaleEntry("lani",
		[2]string{"Laniakea Supercluster", "See which supercluster the Milky Way belongs to"},
		[2]string{"拉尼亞凱亞超星系團", "看銀河系屬於哪個超星系團"},
		[2]string{"拉尼亚凯亚超星系团", "看银河系属于哪个超星系团"}),
	scaleEntry("web",
		[2]string{"Observable universe", "Zoom out to the whole observable universe"},
		[2]string{"可觀測宇宙", "一路縮小到整個可觀測宇宙"},
		[2]string{"可观测宇宙", "一路缩小到整个可观测宇宙"}),
}

var imageAlt = map[string]string{
	"en": "SpaceFlyover logo next to a 3D view of %s.",
	"tw": "SpaceFlyover 標誌，旁邊是%s的 3D 畫面。",
	"cn": "SpaceFlyover 标志，旁边是%s的 3D 画面。",
}

var subject = map[string]map[string]string{
	"en": {"earth": "Earth and its satellites"},
	"tw": {"earth": "地球和衛星"},
	"cn": {"earth": "地球和卫星"},
}

func key(p, scale, code string) string { return p + "?" + scale + "&" + code }

type Handler struct {
	dir     string
	files   http.Handler
	index   map[string][]byte
	sitemap []byte
	robots  []byte
}

func New(dir, siteURL string) (*Handler, error) {
	raw, err := os.ReadFile(filepath.Join(dir, "index.html"))
	if err != nil {
		return nil, err
	}
	start := bytes.Index(raw, []byte(startMarker))
	end := bytes.Index(raw, []byte(endMarker))
	if start < 0 || end < start {
		return nil, fmt.Errorf("index.html 沒有 %s 標記", startMarker)
	}
	siteURL = strings.TrimRight(siteURL, "/")
	h := &Handler{dir: dir, files: http.FileServer(http.Dir(dir)), index: map[string][]byte{}}
	for _, en := range entries {
		for _, l := range langs {
			var b bytes.Buffer
			b.Write(raw[:start])
			b.WriteString(meta(siteURL, en, l))
			b.Write(raw[end+len(endMarker):])
			out := bytes.Replace(b.Bytes(), []byte(`<html lang="en">`), []byte(`<html lang="`+l.html+`">`), 1)
			h.index[key(en.path, en.scale, l.code)] = out
		}
	}
	h.sitemap = sitemap(siteURL)
	h.robots = []byte("User-agent: *\nAllow: /\n\nSitemap: " + siteURL + "/sitemap.xml\n")
	return h, nil
}

func pageURL(site string, en entry, code string) string {
	q := ""
	if en.scale != "" {
		q = "scale=" + en.scale + "&"
	}
	return site + en.path + "?" + q + "lang=" + code
}

func sitemap(site string) []byte {
	e := html.EscapeString
	var b strings.Builder
	b.WriteString(`<?xml version="1.0" encoding="UTF-8"?>` + "\n")
	b.WriteString(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">` + "\n")
	for _, en := range entries {
		for _, l := range langs {
			fmt.Fprintf(&b, "  <url>\n    <loc>%s</loc>\n", e(pageURL(site, en, l.code)))
			for _, o := range langs {
				fmt.Fprintf(&b, `    <xhtml:link rel="alternate" hreflang="%s" href="%s" />`+"\n", o.html, e(pageURL(site, en, o.code)))
			}
			b.WriteString("  </url>\n")
		}
	}
	b.WriteString("</urlset>\n")
	return []byte(b.String())
}

func meta(site string, en entry, l lang) string {
	info := en.text[l.code]
	e := html.EscapeString
	link := func(code string) string { return pageURL(site, en, code) }
	img := site + "/og/" + en.image + "-" + l.code + ".jpg"
	what := subject[l.code][en.image]
	if what == "" {
		what = strings.SplitN(strings.SplitN(info.title, " · ", 2)[0], "｜", 2)[0]
	}
	var b strings.Builder
	w := func(format string, a ...any) { fmt.Fprintf(&b, format+"\n    ", a...) }
	w(`<title>%s</title>`, e(info.title))
	w(`<meta name="description" content="%s" />`, e(info.desc))
	w(`<link rel="canonical" href="%s" />`, e(link(l.code)))
	for _, o := range langs {
		w(`<link rel="alternate" hreflang="%s" href="%s" />`, o.html, e(link(o.code)))
	}
	def := site + en.path
	if en.scale != "" {
		def += "?scale=" + en.scale
	}
	w(`<link rel="alternate" hreflang="x-default" href="%s" />`, e(def))
	w(`<meta property="og:type" content="website" />`)
	w(`<meta property="og:site_name" content="%s" />`, siteName)
	w(`<meta property="og:title" content="%s" />`, e(info.title))
	w(`<meta property="og:description" content="%s" />`, e(info.desc))
	w(`<meta property="og:url" content="%s" />`, e(link(l.code)))
	w(`<meta property="og:image" content="%s" />`, e(img))
	w(`<meta property="og:image:type" content="image/jpeg" />`)
	w(`<meta property="og:image:width" content="1200" />`)
	w(`<meta property="og:image:height" content="630" />`)
	w(`<meta property="og:image:alt" content="%s" />`, e(fmt.Sprintf(imageAlt[l.code], what)))
	w(`<meta property="og:locale" content="%s" />`, l.og)
	for _, o := range langs {
		if o.code != l.code {
			w(`<meta property="og:locale:alternate" content="%s" />`, o.og)
		}
	}
	w(`<meta name="twitter:card" content="summary_large_image" />`)
	w(`<meta name="twitter:title" content="%s" />`, e(info.title))
	w(`<meta name="twitter:description" content="%s" />`, e(info.desc))
	b.WriteString(fmt.Sprintf(`<meta name="twitter:image" content="%s" />`, e(img)))
	return b.String()
}

func (h *Handler) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	clean := path.Clean("/" + r.URL.Path)
	switch clean {
	case "/sitemap.xml":
		w.Header().Set("Content-Type", "application/xml; charset=utf-8")
		w.Header().Set("Cache-Control", "public, max-age=3600")
		_, _ = w.Write(h.sitemap)
		return
	case "/robots.txt":
		w.Header().Set("Content-Type", "text/plain; charset=utf-8")
		w.Header().Set("Cache-Control", "public, max-age=3600")
		_, _ = w.Write(h.robots)
		return
	}
	if clean != "/" && clean != "/index.html" {
		if st, err := os.Stat(filepath.Join(h.dir, filepath.FromSlash(clean))); err == nil && !st.IsDir() {
			if strings.HasPrefix(clean, "/assets/") {
				w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
			}
			h.files.ServeHTTP(w, r)
			return
		}
	}
	p := clean
	q := r.URL.Query()
	scale := ""
	if p == "/" {
		scale = q.Get("scale")
	}
	code := q.Get("lang")
	body, ok := h.index[key(p, scale, code)]
	if !ok {
		body, ok = h.index[key(p, scale, "en")]
	}
	if !ok {
		body, ok = h.index[key(p, "", code)]
	}
	if !ok {
		body = h.index[key("/", "", "en")]
	}
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.Header().Set("Cache-Control", "no-cache")
	_, _ = w.Write(body)
}
