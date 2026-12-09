// The portfolios as the frame's switcher lists them (K08 R2.3, K09 R4.3): a portfolio holds the products, objectives
// and epics, so each comes with the names of its products and value streams and the count of its goals and epics.

export function portfolioSummaries(index) {
  const titleOf = (e) => e.data.title ?? e.id;
  return index.list({ types: ['portfolio'] }).map((p) => {
    const products = index.list({ types: ['product'], where: (e) => e.data.portfolio === p.id && e.data.stage !== 'retired' });
    const ids = new Set(products.map((e) => e.id));
    return {
      id: p.id,
      name: titleOf(p),
      products: products.map(titleOf),
      valueStreams: index.list({ types: ['value-stream'], where: (e) => e.data.portfolio === p.id }).map(titleOf),
      goals: index.list({ types: ['goal'], where: (e) => e.data.portfolio === p.id || ids.has(e.data.product) }).length,
      epics: index.list({ types: ['portfolio-epic'], where: (e) => e.data.portfolio === p.id }).length,
    };
  });
}
