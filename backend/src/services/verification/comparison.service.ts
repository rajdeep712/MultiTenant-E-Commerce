import stringSimilarity from "string-similarity";

export function compareNames(name1: string, name2: string) {
  return stringSimilarity.compareTwoStrings(
    name1.toLowerCase(),
    name2.toLowerCase(),
  );
}
