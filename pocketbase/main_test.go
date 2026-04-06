package main

import (
	"testing"

	"github.com/pocketbase/pocketbase"
)

func TestNewApp(t *testing.T) {
	app := pocketbase.New()
	if app == nil {
		t.Fatal("expected non-nil PocketBase app")
	}
}
