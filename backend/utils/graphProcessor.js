/**
 * Builds trees/hierarchies from valid, deduplicated edges.
 * Handles: multi-parent rule, cycle detection, root finding, depth calculation.
 */

/**
 * Process edges into hierarchies.
 * @param {Array<{from: string, to: string, raw: string}>} edges
 * @returns {{ hierarchies: Array, summary: Object }}
 */
function buildHierarchies(edges) {
  // Build adjacency list and track parents
  // Multi-parent rule: first encountered parent wins; subsequent discarded
  const children = {}; // node -> [children]
  const parent = {};   // node -> parent (first-wins)
  const allNodes = new Set();

  for (const { from, to } of edges) {
    allNodes.add(from);
    allNodes.add(to);

    if (!children[from]) children[from] = [];

    // Multi-parent rule: if 'to' already has a parent, discard this edge
    if (parent[to] !== undefined) {
      // silently discard
      continue;
    }

    parent[to] = from;
    children[from].push(to);
  }

  // Ensure all nodes appear in children map even if they have no children
  for (const node of allNodes) {
    if (!children[node]) children[node] = [];
  }

  // Find connected components using Union-Find
  const components = findConnectedComponents(allNodes, edges);

  const hierarchies = [];

  for (const component of components) {
    // Find roots in this component: nodes with no parent within this component
    const componentNodes = new Set(component);
    const roots = component.filter((n) => parent[n] === undefined || !componentNodes.has(parent[n]));

    if (roots.length === 0) {
      // Pure cycle: no natural root. Use lexicographically smallest node.
      const cycleRoot = component.slice().sort()[0];
      hierarchies.push(buildCycleHierarchy(cycleRoot));
    } else {
      // Build a tree for each root in this component
      for (const root of roots) {
        const hierarchy = buildTreeHierarchy(root, children);
        hierarchies.push(hierarchy);
      }
    }
  }

  // Summary
  const nonCyclic = hierarchies.filter((h) => !h.has_cycle);
  const cyclic = hierarchies.filter((h) => h.has_cycle);

  let largestTreeRoot = null;
  if (nonCyclic.length > 0) {
    // Find tree with greatest depth; tie-break by lex order of root
    const sorted = nonCyclic.slice().sort((a, b) => {
      if (b.depth !== a.depth) return b.depth - a.depth; // larger depth first
      return a.root.localeCompare(b.root); // lex smaller root first
    });
    largestTreeRoot = sorted[0].root;
  }

  const summary = {
    total_trees: nonCyclic.length,
    total_cycles: cyclic.length,
    largest_tree_root: largestTreeRoot,
  };

  // Clean up: remove internal 'depth' field from cyclic hierarchies before returning
  // (cyclic ones have no depth per spec)
  const cleanHierarchies = hierarchies.map((h) => {
    if (h.has_cycle) {
      return { root: h.root, tree: h.tree, has_cycle: true };
    }
    return h;
  });

  return { hierarchies: cleanHierarchies, summary };
}

/**
 * Builds connected components from nodes and edges (undirected).
 */
function findConnectedComponents(allNodes, edges) {
  const nodeList = Array.from(allNodes);
  const adjUndirected = {};
  for (const node of nodeList) adjUndirected[node] = new Set();
  for (const { from, to } of edges) {
    adjUndirected[from].add(to);
    adjUndirected[to].add(from);
  }

  const visited = new Set();
  const components = [];

  for (const node of nodeList) {
    if (!visited.has(node)) {
      const component = [];
      dfsComponent(node, adjUndirected, visited, component);
      components.push(component);
    }
  }

  return components;
}

function dfsComponent(node, adj, visited, component) {
  visited.add(node);
  component.push(node);
  for (const neighbor of adj[node]) {
    if (!visited.has(neighbor)) {
      dfsComponent(neighbor, adj, visited, component);
    }
  }
}

/**
 * Builds a tree hierarchy starting from root, detecting cycles.
 */
function buildTreeHierarchy(root, children) {
  // DFS to detect cycles and build tree structure
  const visited = new Set();
  const recStack = new Set();
  let hasCycle = false;

  function dfs(node) {
    visited.add(node);
    recStack.add(node);
    for (const child of (children[node] || [])) {
      if (!visited.has(child)) {
        dfs(child);
      } else if (recStack.has(child)) {
        hasCycle = true;
      }
    }
    recStack.delete(node);
  }

  dfs(root);

  if (hasCycle) {
    return { root, tree: {}, has_cycle: true };
  }

  // Build tree object recursively
  const tree = buildTreeObject(root, children, new Set());

  // Calculate depth
  const depth = calcDepth(root, children, new Set());

  return { root, tree, has_cycle: false, depth };
}

/**
 * Recursively build the tree as a nested object.
 */
function buildTreeObject(node, children, visited) {
  visited.add(node);
  const obj = {};
  for (const child of (children[node] || [])) {
    if (!visited.has(child)) {
      obj[child] = buildTreeObject(child, children, new Set(visited));
    }
  }
  return obj;
}

/**
 * Calculate depth: number of nodes on longest root-to-leaf path.
 */
function calcDepth(node, children, visited) {
  if (visited.has(node)) return 0;
  visited.add(node);
  const kids = children[node] || [];
  if (kids.length === 0) return 1;
  let maxChildDepth = 0;
  for (const child of kids) {
    const d = calcDepth(child, children, new Set(visited));
    if (d > maxChildDepth) maxChildDepth = d;
  }
  return 1 + maxChildDepth;
}

/**
 * Build a cycle-only hierarchy (no real root exists).
 */
function buildCycleHierarchy(root) {
  return { root, tree: {}, has_cycle: true };
}

module.exports = { buildHierarchies };