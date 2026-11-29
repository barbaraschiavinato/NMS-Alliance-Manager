// Pictures of the cards that can be on screen when a list opens load at once, the others stay lazy.
export const eagerImageCount = 3;

export function imageLoading(eager: boolean) {
  return eager ? ({ loading: "eager", fetchPriority: "high" } as const) : ({ loading: "lazy" } as const);
}
