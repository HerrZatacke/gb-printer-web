import { eq } from 'drizzle-orm';
import { type FastifyPluginAsync } from 'fastify';
import { db } from '@/db/connections';
import {
  binaryFrames,
  binaryImages,
  frames,
  frameGroups,
  imageGroups,
  images,
  imageReferences,
  imageTags,
  palettes,
  plugins,
} from '@/db/schema';
import { anonymousOwner } from '@/db/schema/consts';
import { EndpointUrls } from '@/endpointUrls';

const claimAnonymousRoutes: FastifyPluginAsync = async (app) => {
  app.post(EndpointUrls.POST_CLAIM_ANONYMOUS, async (request, response) => {
    const userId = request.user?.id;
    if (!userId) {
      return response.code(401).send({ error: 'Authentication required' });
    }

    // Claim all anonymous entries across all tables
    const claimed: Record<string, number> = {};

    const tables = [
      { name: 'images', table: images },
      { name: 'image_references', table: imageReferences },
      { name: 'image_tags', table: imageTags },
      { name: 'frames', table: frames },
      { name: 'frame_groups', table: frameGroups },
      { name: 'image_groups', table: imageGroups },
      { name: 'palettes', table: palettes },
      { name: 'plugins', table: plugins },
      { name: 'binary_frames', table: binaryFrames },
      { name: 'binary_images', table: binaryImages },
    ] as const;

    for (const { name, table } of tables) {
      const result = await db
        .update(table)
        .set({ owner: userId })
        .where(eq(table.owner, anonymousOwner))
        .returning({ owner: table.owner });

      claimed[name] = result.length;
    }

    app.log.info({ claimed }, `[auth] User ${userId} claimed anonymous data`);
    return response.send({ claimed, owner: userId });
  });
};

export default claimAnonymousRoutes;
