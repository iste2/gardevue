package migrations

import (
	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/tools/types"

	m "github.com/pocketbase/pocketbase/migrations"
)

func init() {
	m.Register(func(app core.App) error {
		usersCollection, err := app.FindCollectionByNameOrId("users")
		if err != nil {
			return err
		}

		itemsCollection, err := app.FindCollectionByNameOrId("items")
		if err != nil {
			return err
		}

		modelsCollection, err := app.FindCollectionByNameOrId("models")
		if err != nil {
			return err
		}

		// ── outfits collection ─────────────────────────────────────────────
		outfits := core.NewBaseCollection("outfits")

		outfits.Fields.Add(&core.RelationField{
			Name:         "items",
			Required:     false,
			MaxSelect:    20,
			CollectionId: itemsCollection.Id,
		})
		outfits.Fields.Add(&core.RelationField{
			Name:         "model",
			Required:     true,
			MaxSelect:    1,
			CollectionId: modelsCollection.Id,
		})
		outfits.Fields.Add(&core.TextField{
			Name: "dressing_instruction",
			Max:  2000,
		})
		outfits.Fields.Add(&core.TextField{
			Name: "pose",
			Max:  100,
		})
		outfits.Fields.Add(&core.FileField{
			Name:      "image",
			Required:  true,
			MaxSelect: 1,
			MaxSize:   10485760,
			MimeTypes: []string{"image/jpeg", "image/png", "image/webp"},
		})
		outfits.Fields.Add(&core.RelationField{
			Name:          "owner",
			Required:      true,
			MaxSelect:     1,
			CollectionId:  usersCollection.Id,
			CascadeDelete: true,
		})
		outfits.Fields.Add(&core.AutodateField{
			Name:     "created",
			OnCreate: true,
		})
		outfits.Fields.Add(&core.AutodateField{
			Name:     "updated",
			OnCreate: true,
			OnUpdate: true,
		})

		outfits.ListRule = types.Pointer(`owner = @request.auth.id`)
		outfits.ViewRule = types.Pointer(`owner = @request.auth.id`)
		outfits.CreateRule = types.Pointer(`@request.auth.id != "" && @request.body.owner = @request.auth.id`)
		outfits.UpdateRule = types.Pointer(`owner = @request.auth.id`)
		outfits.DeleteRule = types.Pointer(`owner = @request.auth.id`)

		outfits.AddIndex("idx_outfits_owner", false, "owner", "")

		if err := app.Save(outfits); err != nil {
			return err
		}

		return nil
	}, func(app core.App) error {
		if outfits, err := app.FindCollectionByNameOrId("outfits"); err == nil {
			if err := app.Delete(outfits); err != nil {
				return err
			}
		}
		return nil
	})
}
