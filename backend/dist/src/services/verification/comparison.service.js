import stringSimilarity from "string-similarity";
export function compareNames(name1, name2) {
    return stringSimilarity.compareTwoStrings(name1.toLowerCase(), name2.toLowerCase());
}
