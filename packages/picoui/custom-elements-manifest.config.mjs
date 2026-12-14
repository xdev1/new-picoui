// The Custom Elements Manifest of the element (its attributes, slots, CSS parts and events, from its class's JSDoc
// tags), into `.generated/custom-elements.json` (`package.json`'s `customElements`), for the editors and the
// documentation site's API tables (`packages/docs`).
export default {
  globs: ['src/main/components/file-upload/element/file-upload-element-base.ts'],
  plugins: [observedAttributesAsConst()],
};

// The analyzer reads `static observedAttributes = [...]`, not with `as const`: the attributes of such a list.
function observedAttributesAsConst() {
  return {
    name: 'observed-attributes-as-const',
    analyzePhase({ ts, node, moduleDoc }) {
      if (!ts.isClassDeclaration(node)) {
        return;
      }

      const declaration = moduleDoc.declarations?.find((candidate) => candidate.name === node.name?.getText());
      const member = node.members.find((candidate) => candidate.name?.getText() === 'observedAttributes');
      const list = member?.initializer && ts.isAsExpression(member.initializer)
        ? member.initializer.expression
        : undefined;

      if (declaration === undefined || list === undefined || !ts.isArrayLiteralExpression(list)) {
        return;
      }

      declaration.attributes = list.elements.filter(ts.isStringLiteral).map((element) => ({ name: element.text }));
    },
  };
}
