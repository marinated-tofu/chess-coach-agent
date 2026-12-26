import { useEffect } from 'react';
import { getLibraryPage, getLibraryProgress, type LibraryFilters } from '../lib/libraryApi';
import { getToday } from '../lib/todayApi';
import { registerTools, text } from '../lib/webmcp';
import { useWorkspace } from '../workspace/WorkspaceContext';

// Opponents pick their own names, so results can carry text the player didn't write.
const READ = { readOnlyHint: true, untrustedContentHint: true };

/** Lets an agent in the browser read the loaded player's games and progress. Nothing here syncs, analyses or saves. */
export function WebMcpTools() {
  const { player, platform } = useWorkspace();
  const name = player.trim();

  useEffect(() => {
    if (!name) return;
    return registerTools([
      {
        name: 'get_today_summary',
        description: "Return the player's ratings, practice reviews due, and latest game with its first critical moment.",
        inputSchema: { type: 'object', properties: {} },
        annotations: READ,
        execute: async () => JSON.stringify(await getToday(name, platform))
      },
      {
        name: 'search_games',
        description: "Search the player's stored games. Returns up to 20, with accuracy, blunders and a link to each review.",
        inputSchema: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'Words to look for, such as an opponent or an opening.' },
            result: { type: 'string', enum: ['win', 'loss', 'draw'] },
            color: { type: 'string', enum: ['white', 'black'], description: 'The colour the player had.' },
            time_class: { type: 'string', enum: ['bullet', 'blitz', 'rapid', 'daily'] },
            sort: { type: 'string', enum: ['date', 'blunders'], description: 'Newest first, or most blunders first.' }
          }
        },
        annotations: READ,
        execute: async (input) => {
          const filters = {
            q: text(input.query), result: text(input.result), color: text(input.color),
            time_class: text(input.time_class), sort: text(input.sort)
          } as LibraryFilters;
          const page = await getLibraryPage(name, platform, filters, 0, 20);
          return JSON.stringify({
            total: page.total,
            games: page.items.map((game) => ({
              ...game, review_url: `${location.origin}/games/${encodeURIComponent(game.game_id)}`
            }))
          });
        }
      },
      {
        name: 'get_progress',
        description: "Return the player's rating history by time control and the themes behind their most frequent mistakes.",
        inputSchema: { type: 'object', properties: {} },
        annotations: READ,
        execute: async () => JSON.stringify(await getLibraryProgress(name, platform))
      }
    ]);
  }, [name, platform]);

  return null;
}
