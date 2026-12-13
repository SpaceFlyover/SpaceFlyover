// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

package fetch

import (
	"bytes"
	"context"
	"crypto/tls"
	"database/sql"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"net/http/cookiejar"
	neturl "net/url"
	"time"
)

const DefaultUserAgent = "space-map-worker"

type Dataset struct {
	ID   string
	Name string
	// MinGap 是兩次抓取之間至少要隔多久，包含失敗的那次
	MinGap time.Duration
}

type Result struct {
	RowsFetched    int
	RowsInserted   int
	LastObservedAt time.Time
}

func (r *Result) ObserveTime(t time.Time) {
	if t.After(r.LastObservedAt) {
		r.LastObservedAt = t
	}
}

type Env struct {
	DB     *sql.DB
	Fetch  *Fetcher
	Now    func() time.Time
	Logger *slog.Logger
}

type Pipeline interface {
	Dataset() Dataset
	Run(ctx context.Context, env Env) (Result, error)
}

type Fetcher struct {
	Client    *http.Client
	UserAgent string
	MaxBytes  int64
	Retries   int
	Backoff   time.Duration
}

func NewFetcher(userAgent string) *Fetcher {
	if userAgent == "" {
		userAgent = DefaultUserAgent
	}
	jar, _ := cookiejar.New(nil)
	t := http.DefaultTransport.(*http.Transport).Clone()
	t.TLSClientConfig = &tls.Config{MinVersion: tls.VersionTLS12}
	return &Fetcher{
		Client:    &http.Client{Timeout: 60 * time.Second, Transport: t, Jar: jar},
		UserAgent: userAgent,
		MaxBytes:  50 << 20,
		Retries:   2,
		Backoff:   5 * time.Second,
	}
}

type HTTPError struct {
	URL    string
	Status int
}

func (e *HTTPError) Error() string { return fmt.Sprintf("GET %s: HTTP %d", e.URL, e.Status) }

func (f *Fetcher) Get(ctx context.Context, url, redactedURL string) ([]byte, error) {
	var lastErr error
	wait := f.Backoff
	for attempt := 0; attempt <= f.Retries; attempt++ {
		if attempt > 0 {
			select {
			case <-ctx.Done():
				return nil, ctx.Err()
			case <-time.After(wait):
			}
			wait *= 2
		}
		body, err := f.get(ctx, url, redactedURL)
		if err == nil {
			return body, nil
		}
		lastErr = err
		if !retryable(err) {
			break
		}
	}
	return nil, lastErr
}

func (f *Fetcher) get(ctx context.Context, url, redactedURL string) ([]byte, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
	if err != nil {
		return nil, fmt.Errorf("build request for %s: %w", redactedURL, err)
	}
	req.Header.Set("User-Agent", f.UserAgent)
	req.Header.Set("Accept", "application/json, text/csv, */*")
	resp, err := f.Client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("GET %s: %w", redactedURL, unwrapURLError(err))
	}
	defer resp.Body.Close()
	if resp.StatusCode < 200 || resp.StatusCode > 299 {
		_, _ = io.Copy(io.Discard, io.LimitReader(resp.Body, 1<<16))
		return nil, &HTTPError{URL: redactedURL, Status: resp.StatusCode}
	}
	body, err := io.ReadAll(io.LimitReader(resp.Body, f.MaxBytes+1))
	if err != nil {
		return nil, fmt.Errorf("read %s: %w", redactedURL, err)
	}
	if int64(len(body)) > f.MaxBytes {
		return nil, fmt.Errorf("GET %s: response larger than %d bytes", redactedURL, f.MaxBytes)
	}
	return bytes.TrimPrefix(body, []byte("\xef\xbb\xbf")), nil
}

func retryable(err error) bool {
	if errors.Is(err, context.Canceled) {
		return false
	}
	var httpErr *HTTPError
	if errors.As(err, &httpErr) {
		return httpErr.Status >= 500 || httpErr.Status == http.StatusTooManyRequests
	}
	return true
}

func unwrapURLError(err error) error {
	var ue *neturl.Error
	if errors.As(err, &ue) && ue.Err != nil {
		return ue.Err
	}
	return err
}
