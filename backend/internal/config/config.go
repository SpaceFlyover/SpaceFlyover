// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

package config

import (
	"errors"
	"os"
	"strings"
)

const (
	DefaultAddr    = "127.0.0.1:3100"
	DefaultSiteURL = "https://spaceflyover.com"
)

type Config struct {
	DatabaseURL        string
	Addr               string
	SpaceTrackUser     string
	SpaceTrackPassword string
	UserAgent          string
	WebDir             string
	SiteURL            string
}

func Load() Config {
	c := Config{
		DatabaseURL:        strings.TrimSpace(os.Getenv("DATABASE_URL")),
		Addr:               strings.TrimSpace(os.Getenv("ADDR")),
		SpaceTrackUser:     os.Getenv("SPACETRACK_USER"),
		SpaceTrackPassword: os.Getenv("SPACETRACK_PASSWORD"),
		UserAgent:          strings.TrimSpace(os.Getenv("USER_AGENT")),
		WebDir:             strings.TrimSpace(os.Getenv("WEB_DIR")),
		SiteURL:            strings.TrimSpace(os.Getenv("SITE_URL")),
	}
	if c.Addr == "" {
		c.Addr = DefaultAddr
	}
	if c.SiteURL == "" {
		c.SiteURL = DefaultSiteURL
	}
	return c
}

func (c Config) RequireDB() error {
	if c.DatabaseURL == "" {
		return errors.New("DATABASE_URL 沒有設定")
	}
	return nil
}
