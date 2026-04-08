package main

import (
	"log"

	"github.com/pocketbase/pocketbase"
	"github.com/pocketbase/pocketbase/apis"
	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/plugins/migratecmd"
	"github.com/pocketbase/pocketbase/tools/osutils"

	_ "pocketbase-template/migrations"
)

func main() {
	app := pocketbase.New()

	migratecmd.MustRegister(app, app.RootCmd, migratecmd.Config{
		Automigrate: osutils.IsProbablyGoRun(),
	})

	// Validate that an outfit can only be made public if all its items and
	// the linked model are also public.
	app.OnRecordUpdate("outfits").BindFunc(func(e *core.RecordEvent) error {
		if !e.Record.GetBool("public") {
			return e.Next()
		}

		// Check model
		modelId := e.Record.GetString("model")
		if modelId != "" {
			model, err := e.App.FindRecordById("models", modelId)
			if err != nil {
				return apis.NewBadRequestError("Model nicht gefunden", nil)
			}
			if !model.GetBool("public") {
				return apis.NewBadRequestError("Outfit kann nicht öffentlich sein: Das verknüpfte Model ist nicht öffentlich.", nil)
			}
		}

		// Check items
		itemIds := e.Record.GetStringSlice("items")
		for _, itemId := range itemIds {
			item, err := e.App.FindRecordById("items", itemId)
			if err != nil {
				return apis.NewBadRequestError("Item nicht gefunden", nil)
			}
			if !item.GetBool("public") {
				return apis.NewBadRequestError("Outfit kann nicht öffentlich sein: Nicht alle verknüpften Items sind öffentlich.", nil)
			}
		}

		return e.Next()
	})

	if err := app.Start(); err != nil {
		log.Fatal(err)
	}
}
