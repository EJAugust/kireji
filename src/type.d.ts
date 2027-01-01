/**
 * The packed bootstrap indexes the tree and links prototypes before calling
 * the root boot action once. Projects may override src/boot.js or provide
 * the legacy root require action. Unpacked CLI commands run without a tree.
 */
// Explicit children without a base inherit the corresponding prototype child.
// Inherited-only children still share identity until hydration creates clones.
// The imported abstract domains supply Studio and demo bases. Their legacy
// controller actions depend on the pending runtime migration.
interface KirejiRoot {
 boot(): unknown
 require?(hostname: string): unknown
}
