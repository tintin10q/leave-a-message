/**
 * Function that returns the intersection between two sets. Overlapping elements
 * The type system will complain if there is never an intersection between the sets
 * The type system will also know what the type of the output set is. Namely, the type of setA | setB
 * If setB is not the type of set A than there is no point as there is no intersection
 * @param setA
 * @param setB
 */
export function intersection<S1>(setA: Set<S1>, setB: Set<S1>): Set<S1> {
  const intersectionSet: Set<S1> = new Set();

  for (const i of setB) {
    if (setA.has(i)) intersectionSet.add(i);
  }
  return intersectionSet;
}

/**
 * Function that returns the difference between two sets. Only return elements from setA if they are not in SetB
 * The type system will complain if there is never an intersection between the sets
 * The type system will also know what the type of the output set is. Namely, the type of setA
 * If setB is not the type of set A than there is no point as there is no intersection
 * @param {Set} setA
 * @param {Set} setB
 */
export function difference<S1, S2>(setA: Set<S1>, setB: Set<S1 | S2>): Set<S1> {
  const differenceSet: Set<S1> = new Set();

  for (const i of setA) {
    if (!setB.has(i)) differenceSet.add(i);
  }
  return differenceSet;
}

/**
 * Return the union of two sets
 * @param setA
 * @param setB
 */
export function union<S1, S2>(setA: Set<S1>, setB: Set<S2>): Set<S1 | S2> {
  return new Set([...setA, ...setB]);
}

/**
 * Symmetric difference between two sets
 * @param setA
 * @param setB
 */
export function symmetricdifference<S1, S2>(
  setA: Set<S1 | S2>,
  setB: Set<S1 | S2>
): Set<S1 | S2> {
  const intersectionSet = intersection(setA, setB);
  const symmetricdifferenceSet: Set<S1 | S2> = new Set();

  for (const i of setA) {
    if (!intersectionSet.has(i)) symmetricdifferenceSet.add(i);
  }

  for (const i of setB) {
    if (!intersectionSet.has(i)) symmetricdifferenceSet.add(i);
  }

  return symmetricdifferenceSet;
}
