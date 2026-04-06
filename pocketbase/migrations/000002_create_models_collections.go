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

		// ── models collection ──────────────────────────────────────────────
		models := core.NewBaseCollection("models")

		models.Fields.Add(&core.FileField{
			Name:      "face_image",
			Required:  true,
			MaxSelect: 1,
			MaxSize:   10485760,
			MimeTypes: []string{"image/jpeg", "image/png", "image/webp", "image/heic"},
		})
		models.Fields.Add(&core.FileField{
			Name:      "generated_image",
			Required:  false,
			MaxSelect: 1,
			MaxSize:   10485760,
			MimeTypes: []string{"image/jpeg", "image/png", "image/webp"},
		})
		models.Fields.Add(&core.SelectField{
			Name:      "gender",
			Required:  true,
			MaxSelect: 1,
			Values:    []string{"male", "female", "diverse"},
		})
		models.Fields.Add(&core.SelectField{
			Name:      "body_type",
			Required:  true,
			MaxSelect: 1,
			Values:    []string{"ectomorph", "mesomorph", "endomorph"},
		})
		models.Fields.Add(&core.NumberField{
			Name:     "height",
			Required: true,
			Min:      types.Pointer(100.0),
			Max:      types.Pointer(250.0),
		})
		models.Fields.Add(&core.TextField{
			Name: "name",
			Max:  200,
		})
		models.Fields.Add(&core.RelationField{
			Name:          "owner",
			Required:      true,
			MaxSelect:     1,
			CollectionId:  usersCollection.Id,
			CascadeDelete: true,
		})
		models.Fields.Add(&core.BoolField{
			Name: "public",
		})
		models.Fields.Add(&core.AutodateField{
			Name:     "created",
			OnCreate: true,
		})
		models.Fields.Add(&core.AutodateField{
			Name:     "updated",
			OnCreate: true,
			OnUpdate: true,
		})

		models.ListRule = types.Pointer(`owner = @request.auth.id || (public = true && @request.auth.id != "")`)
		models.ViewRule = types.Pointer(`owner = @request.auth.id || (public = true && @request.auth.id != "")`)
		models.CreateRule = types.Pointer(`@request.auth.id != "" && @request.body.owner = @request.auth.id`)
		models.UpdateRule = types.Pointer(`owner = @request.auth.id`)
		models.DeleteRule = types.Pointer(`owner = @request.auth.id`)

		models.AddIndex("idx_models_owner", false, "owner", "")
		models.AddIndex("idx_models_public", false, "public", "")

		if err := app.Save(models); err != nil {
			return err
		}

		// ── collection_models (join table) ─────────────────────────────────
		collectionModels := core.NewBaseCollection("collection_models")

		collectionModels.Fields.Add(&core.RelationField{
			Name:          "collection_ref",
			Required:      true,
			MaxSelect:     1,
			CollectionId:  collectionsCollection.Id,
			CascadeDelete: true,
		})
		collectionModels.Fields.Add(&core.RelationField{
			Name:          "model",
			Required:      true,
			MaxSelect:     1,
			CollectionId:  models.Id,
			CascadeDelete: true,
		})
		collectionModels.Fields.Add(&core.AutodateField{
			Name:     "created",
			OnCreate: true,
		})

		collectionModels.ListRule = types.Pointer(`collection_ref.owner = @request.auth.id`)
		collectionModels.ViewRule = types.Pointer(`collection_ref.owner = @request.auth.id`)
		collectionModels.CreateRule = types.Pointer(`@request.auth.id != "" && @request.body.collection_ref.owner = @request.auth.id && (model.owner = @request.auth.id || model.public = true)`)
		collectionModels.UpdateRule = nil
		collectionModels.DeleteRule = types.Pointer(`collection_ref.owner = @request.auth.id`)

		collectionModels.AddIndex("idx_cm_unique", true, "collection_ref, model", "")

		if err := app.Save(collectionModels); err != nil {
			return err
		}

		return nil
	}, func(app core.App) error {
		if cm, err := app.FindCollectionByNameOrId("collection_models"); err == nil {
			if err := app.Delete(cm); err != nil {
				return err
			}
		}
		if models, err := app.FindCollectionByNameOrId("models"); err == nil {
			if err := app.Delete(models); err != nil {
				return err
			}
		}
		return nil
	})
}
