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

		collectionsCollection, err := app.FindCollectionByNameOrId("collections")
		if err != nil {
			return err
		}

		// ── outfit_generations collection ──────────────────────────────────
		generations := core.NewBaseCollection("outfit_generations")

		generations.Fields.Add(&core.TextField{
			Name:     "prompt",
			Required: true,
			Max:      2000,
		})
		generations.Fields.Add(&core.RelationField{
			Name:         "collection_refs",
			Required:     false,
			MaxSelect:    20,
			CollectionId: collectionsCollection.Id,
		})
		generations.Fields.Add(&core.NumberField{
			Name:     "outfit_count",
			Required: true,
			Min:      types.Pointer(1.0),
			Max:      types.Pointer(5.0),
		})
		generations.Fields.Add(&core.RelationField{
			Name:          "owner",
			Required:      true,
			MaxSelect:     1,
			CollectionId:  usersCollection.Id,
			CascadeDelete: true,
		})
		generations.Fields.Add(&core.AutodateField{
			Name:     "created",
			OnCreate: true,
		})
		generations.Fields.Add(&core.AutodateField{
			Name:     "updated",
			OnCreate: true,
			OnUpdate: true,
		})

		generations.ListRule = types.Pointer(`owner = @request.auth.id`)
		generations.ViewRule = types.Pointer(`owner = @request.auth.id`)
		generations.CreateRule = types.Pointer(`@request.auth.id != "" && @request.body.owner = @request.auth.id`)
		generations.UpdateRule = types.Pointer(`owner = @request.auth.id`)
		generations.DeleteRule = types.Pointer(`owner = @request.auth.id`)

		generations.AddIndex("idx_generations_owner", false, "owner", "")

		if err := app.Save(generations); err != nil {
			return err
		}

		// ── add fields to outfits collection ──────────────────────────────
		outfits, err := app.FindCollectionByNameOrId("outfits")
		if err != nil {
			return err
		}

		outfits.Fields.Add(&core.RelationField{
			Name:         "generation",
			Required:     false,
			MaxSelect:    1,
			CollectionId: generations.Id,
		})
		outfits.Fields.Add(&core.BoolField{
			Name: "saved",
		})
		outfits.Fields.Add(&core.BoolField{
			Name: "public",
		})

		outfits.ListRule = types.Pointer(`owner = @request.auth.id || (public = true && @request.auth.id != "")`)
		outfits.ViewRule = types.Pointer(`owner = @request.auth.id || (public = true && @request.auth.id != "")`)

		outfits.AddIndex("idx_outfits_generation", false, "generation", "")
		outfits.AddIndex("idx_outfits_saved", false, "saved", "")
		outfits.AddIndex("idx_outfits_public", false, "public", "")

		if err := app.Save(outfits); err != nil {
			return err
		}

		return nil
	}, func(app core.App) error {
		// ── rollback: remove outfit fields, then drop generations ──────────
		if outfits, err := app.FindCollectionByNameOrId("outfits"); err == nil {
			outfits.Fields.RemoveByName("generation")
			outfits.Fields.RemoveByName("saved")
			outfits.Fields.RemoveByName("public")

			outfits.ListRule = types.Pointer(`owner = @request.auth.id`)
			outfits.ViewRule = types.Pointer(`owner = @request.auth.id`)

			outfits.RemoveIndex("idx_outfits_generation")
			outfits.RemoveIndex("idx_outfits_saved")
			outfits.RemoveIndex("idx_outfits_public")

			if err := app.Save(outfits); err != nil {
				return err
			}
		}

		if generations, err := app.FindCollectionByNameOrId("outfit_generations"); err == nil {
			if err := app.Delete(generations); err != nil {
				return err
			}
		}

		return nil
	})
}
