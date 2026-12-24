// The owner's own artwork for the product, written by the product kit's setup
//   node <skill>/scripts/new-site.cjs my-site --kind product --form can --label art.png
//   node <skill>/scripts/new-site.cjs my-site --kind product --label a.png,b.png,c.png
//   node <skill>/scripts/add-kit.cjs my-site product --label art.png --form bottle
// and read by the world file: `label` is the first of `labels`, which are the product's variants
// in order. null or []: the example's own stand in. When world.js comes to name the labels
// itself, set these back to null and [] so nothing here points at a file that has gone.
export const ARTWORK = { label: null, labels: [], form: null }
