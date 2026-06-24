const { isValidEdge, parseEdge } = require("../utils/validator");
const { buildHierarchies } = require("../utils/graphProcessor");

// ⚠️  REPLACE with your actual college email before submission
const EMAIL_ID = "YOUR_COLLEGE_EMAIL@college.edu";

const USER_ID = "aprana_29092005";
const COLLEGE_ROLL_NUMBER = "231099012";

function processData(req, res, next) {
  try {
    const { data } = req.body;

    // Basic input validation
    if (!data || !Array.isArray(data)) {
      return res.status(400).json({
        error: "Invalid request body. 'data' must be an array.",
      });
    }

    const invalidEntries = [];
    const duplicateEdges = [];
    const seenEdges = new Set();
    const validEdges = [];

    // Step 1: Validate and deduplicate
    for (const entry of data) {
      const trimmed = typeof entry === "string" ? entry.trim() : String(entry);

      if (!isValidEdge(trimmed)) {
        invalidEntries.push(trimmed);
        continue;
      }

      if (seenEdges.has(trimmed)) {
        // Track duplicates (only once per duplicate edge regardless of repetition count)
        if (!duplicateEdges.includes(trimmed)) {
          duplicateEdges.push(trimmed);
        }
        continue; // Skip duplicate
      }

      seenEdges.add(trimmed);
      validEdges.push(parseEdge(trimmed));
    }

    // Step 2: Build hierarchies from valid, unique edges
    const { hierarchies, summary } = buildHierarchies(validEdges);

    // Step 3: Return response
    return res.status(200).json({
      user_id: USER_ID,
      email_id: EMAIL_ID,
      college_roll_number: COLLEGE_ROLL_NUMBER,
      hierarchies,
      invalid_entries: invalidEntries,
      duplicate_edges: duplicateEdges,
      summary,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { processData };