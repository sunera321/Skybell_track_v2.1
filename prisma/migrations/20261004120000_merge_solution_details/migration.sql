-- Merge the two per-person solution columns into one "Solution details".
-- When one text already contains the other, keep the longer one.
ALTER TABLE "Site" ADD COLUMN "solutionDetails" TEXT;

UPDATE "Site" SET "solutionDetails" = CASE
  WHEN COALESCE("solutionDetailsLochana", '') = '' THEN NULLIF("solutionDetailsBuddika", '')
  WHEN COALESCE("solutionDetailsBuddika", '') = '' THEN "solutionDetailsLochana"
  WHEN POSITION("solutionDetailsLochana" IN "solutionDetailsBuddika") > 0 THEN "solutionDetailsBuddika"
  WHEN POSITION("solutionDetailsBuddika" IN "solutionDetailsLochana") > 0 THEN "solutionDetailsLochana"
  ELSE "solutionDetailsLochana" || E'\n\n' || "solutionDetailsBuddika"
END;

ALTER TABLE "Site" DROP COLUMN "solutionDetailsLochana",
DROP COLUMN "solutionDetailsBuddika";
