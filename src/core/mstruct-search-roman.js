/** Search validates each figure list independently of the authored chain boundary. */
export function romanFigureValidationSource(source) {
  return source.replace(/\[([^\[\]]*)\]/g, (list, body) => /(?:-x|-)$/.test(body) ? list : `[${body}-x]`);
}

const FIGURE_LIST = /\[([^\[\]]*)\]/;
const FIGURE_ENDING = /(-x|-)$/;

export function romanFigureWildcard(source) {
  const list = FIGURE_LIST.exec(source);
  if (!list || !/[?*]/.test(list[1])) return null;
  const ending = list[1].match(FIGURE_ENDING)?.[0] ?? "";
  const items = list[1].replace(FIGURE_ENDING, "").split(",").map(item => item.trim());
  const figures = items.filter(item => item !== "*" && item !== "?").sort();
  const hasMany = items.includes("*");
  const min = Math.max(2, items.length);
  const max = hasMany ? 4 : items.length;
  const sample = [...figures, ...Array(min - figures.length).fill("2")];
  const degree = figure => Number(figure.match(/\d+$/)?.[0]);
  sample.sort((left, right) => degree(right) - degree(left));
  const prefix = source.slice(0, list.index);
  const suffix = source.slice(list.index + list[0].length);
  return {
    prefix, suffix,
    sample: `${prefix}[${sample.join(",")}${ending}]${suffix}`,
    part: { kind: "roman-figure-list", figures, min, max, requireBreak: ending === "-x" },
  };
}

export function matchRomanFigureWildcard(pattern, atom) {
  const list = FIGURE_LIST.exec(atom ?? "");
  if (!list || list[0] !== atom || (pattern.requireBreak && !list[1].endsWith("-x"))) return false;
  const items = list[1].replace(FIGURE_ENDING, "").split(",").map(item => item.trim());
  if (items.length < pattern.min || items.length > pattern.max) return false;
  return pattern.figures.every(figure => {
    const index = items.indexOf(figure);
    if (index === -1) return false;
    items.splice(index, 1);
    return true;
  });
}

/** Keep the literal source separately; these views add inherited names and
 * make an omitted/- query ending unrestricted while -x stays explicit. */
export function romanFigureSearchViews(source, result, chain, heads) {
  const figure = result?.generalFigure;
  if (!figure) return [];
  const atoms = result.atoms ?? [source];
  const figureIndex = atoms.indexOf(source.slice(figure.start, figure.end));
  if (figureIndex < 0) return [];
  const ownHead = atoms.slice(0, figureIndex);
  if (chain?.index === 0 && !figure.pure) heads?.set(chain.id, ownHead);
  const head = figure.pure ? heads?.get(chain?.id) ?? [] : ownHead;
  const tail = atoms.slice(figureIndex + 1);
  const body = source.slice(figure.start + 1, figure.end - 1).replace(/(?:-x|-)$/, "");
  const endings = figure.link === "break" ? ["", "-", "-x"] : ["", "-"];
  const views = new Map();
  for (const ending of endings) {
    const list = `[${body}${ending}]`;
    for (const prefix of [head, []]) {
      const viewAtoms = [...prefix, list, ...tail];
      const viewSource = viewAtoms.join("");
      views.set(viewSource, { source: viewSource, atoms: viewAtoms });
    }
  }
  return [...views.values()];
}

export function harmonySearchViews(alternative) {
  return [alternative, ...(alternative.romanFigureViews ?? [])];
}
