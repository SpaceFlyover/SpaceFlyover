// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

package web

import (
	"io"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

const testIndex = `<!doctype html>
<html lang="en">
  <head>
    <!--meta-->
    <title>old</title>
    <!--/meta-->
  </head>
  <body><div id="app"></div></body>
</html>`

func newTest(t *testing.T) *Handler {
	t.Helper()
	dir := t.TempDir()
	if err := os.WriteFile(filepath.Join(dir, "index.html"), []byte(testIndex), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.MkdirAll(filepath.Join(dir, "assets"), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, "assets", "a.js"), []byte("x"), 0o644); err != nil {
		t.Fatal(err)
	}
	h, err := New(dir, "https://example.com/")
	if err != nil {
		t.Fatal(err)
	}
	return h
}

func get(t *testing.T, h *Handler, url string) (string, string) {
	t.Helper()
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest("GET", url, nil))
	b, _ := io.ReadAll(rec.Body)
	return string(b), rec.Header().Get("Cache-Control")
}

func TestLanguages(t *testing.T) {
	h := newTest(t)
	cases := []struct{ url, want, lang, img string }{
		{"/", "Satellites, planets and galaxies in 3D", `lang="en"`, "/og/earth-en.jpg"},
		{"/?lang=tw", "3D 衛星、行星和星系地圖", `lang="zh-Hant-TW"`, "/og/earth-tw.jpg"},
		{"/stats?lang=tw", "衛星統計｜SpaceFlyover", `lang="zh-Hant-TW"`, "/og/earth-tw.jpg"},
		{"/nope?lang=xx", "Satellites, planets and galaxies in 3D", `lang="en"`, "/og/earth-en.jpg"},
		{"/about?lang=tw", "關於｜SpaceFlyover", `lang="zh-Hant-TW"`, "/og/earth-tw.jpg"},
		{"/privacy?lang=cn", "隐私政策｜SpaceFlyover", `lang="zh-Hans-CN"`, "/og/earth-cn.jpg"},
		{"/terms", "Terms of Use · SpaceFlyover", `lang="en"`, "/og/earth-en.jpg"},
		{"/?scale=web&lang=tw", "可觀測宇宙｜SpaceFlyover", `lang="zh-Hant-TW"`, "/og/web-tw.jpg"},
		{"/?scale=sky", "Traditional sky · SpaceFlyover", `lang="en"`, "/og/sky-en.jpg"},
		{"/?scale=solar&lang=cn", "太阳系｜SpaceFlyover", `lang="zh-Hans-CN"`, "/og/solar-cn.jpg"},
		{"/?scale=bogus&lang=tw", "3D 衛星、行星和星系地圖", `lang="zh-Hant-TW"`, "/og/earth-tw.jpg"},
		{"/stats?scale=web&lang=en", "Satellite statistics", `lang="en"`, "/og/earth-en.jpg"},
	}
	for _, c := range cases {
		body, cache := get(t, h, c.url)
		for _, s := range []string{c.want, c.lang, `content="https://example.com` + c.img + `"`} {
			if !strings.Contains(body, s) {
				t.Errorf("%s: 缺少 %q", c.url, s)
			}
		}
		if strings.Contains(body, "<title>old</title>") {
			t.Errorf("%s: 舊的 meta 沒有被換掉", c.url)
		}
		if cache != "no-cache" {
			t.Errorf("%s: Cache-Control = %q", c.url, cache)
		}
	}
}

func TestStaticFiles(t *testing.T) {
	h := newTest(t)
	body, cache := get(t, h, "/assets/a.js")
	if body != "x" || !strings.Contains(cache, "immutable") {
		t.Errorf("assets: body %q cache %q", body, cache)
	}
	for _, u := range []string{"/index.html", "/../index.html"} {
		body, _ = get(t, h, u)
		if !strings.Contains(body, "Satellites, planets") {
			t.Errorf("%s 回傳了沒換過 meta 的 index.html", u)
		}
	}
}

func TestMissingMarker(t *testing.T) {
	dir := t.TempDir()
	_ = os.WriteFile(filepath.Join(dir, "index.html"), []byte("<html></html>"), 0o644)
	if _, err := New(dir, "https://example.com"); err == nil {
		t.Error("沒有標記時應該回傳錯誤")
	}
}

func TestSitemapAndRobots(t *testing.T) {
	h := newTest(t)
	body, _ := get(t, h, "/sitemap.xml")
	if want := len(entries) * len(langs); strings.Count(body, "<loc>") != want {
		t.Fatalf("loc count %d, want %d", strings.Count(body, "<loc>"), want)
	}
	for _, s := range []string{
		"<loc>https://example.com/?lang=tw</loc>",
		"<loc>https://example.com/?scale=web&amp;lang=en</loc>",
		"<loc>https://example.com/privacy?lang=cn</loc>",
		`hreflang="zh-Hant-TW" href="https://example.com/about?lang=tw"`,
	} {
		if !strings.Contains(body, s) {
			t.Fatalf("sitemap missing %s", s)
		}
	}
	body, _ = get(t, h, "/robots.txt")
	if !strings.Contains(body, "Sitemap: https://example.com/sitemap.xml") {
		t.Fatalf("robots %s", body)
	}
}
