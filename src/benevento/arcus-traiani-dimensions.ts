// Height follows published descriptions; facade width is photo-proportioned
// from the Ministry of Culture frontal reference, not a claimed measured survey.
// The frequently repeated 8.6m figure has an unresolved dimensional referent.
// This module stays dependency-free for the town worker's curtain-wall joins.
export const TRAJAN_DIMENSIONS = { width: 13.4, coreWidth: 12.6, depth: 6, opening: 5.2, spring: 5.6, height: 15.6 };

// Hypothetical wall-walk connection inside the attic, below the roof.
// The deck sits on the extrados block and meets the curtain at both cheeks.
export const AUREA_WALK = { floor: 10.65, ceiling: 13.43, half: .96 };

// Local positions beyond the inward swing. Ansprand keeps the left post.
export const AUREA_POSTS = [[2.65,6.35],[-2.72,5.96]] as const;
