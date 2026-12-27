import Type, { type Static } from 'typebox';

export const Kitchen = Type.Object({
  id: Type.Integer(),
  name: Type.String(),
});
export type Kitchen = Static<typeof Kitchen>;
