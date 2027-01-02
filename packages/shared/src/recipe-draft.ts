import Type, { type Static } from 'typebox';

export const Unit = Type.Enum(['cup', 'tbsp', 'tsp', 'g', 'kg', 'ml', 'count', 'pinch']);
export type Unit = Static<typeof Unit>;

export const IngredientDraft = Type.Object(
  {
    name: Type.String(),
    quantity: Type.Union([Type.Number(), Type.Null()]),
    unit: Type.Union([Unit, Type.Null()]),
    note: Type.Union([Type.String(), Type.Null()]),
  },
  { additionalProperties: false },
);
export type IngredientDraft = Static<typeof IngredientDraft>;

export const RecipeDraft = Type.Object(
  {
    title: Type.String(),
    servings: Type.Union([Type.Integer(), Type.Null()]),
    ingredients: Type.Array(IngredientDraft),
    steps: Type.Array(Type.String()),
  },
  { additionalProperties: false },
);
export type RecipeDraft = Static<typeof RecipeDraft>;
