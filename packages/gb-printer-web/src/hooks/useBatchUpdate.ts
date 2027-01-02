import { useQueryClient } from '@tanstack/react-query';
import { type RGBNPalette } from 'gb-image-decoder';
import {
  fromCreationDate,
  toCreationDate,
  SortDirection,
  type Image,
  type MonochromeImage,
  type RGBNImage,
} from 'gb-printer-schemas';
import { useCallback, useMemo } from 'react';
import { Updatable, UpdatableMonochrome, UPDATATABLES, type ImageUpdatable } from '@/consts/batchActionTypes';
import { useGalleryTreeContext } from '@/contexts/GalleryTreeContext';
import { useImageQueryParams } from '@/hooks/useImageQueryParams';
import { useStores } from '@/hooks/useStores';
import { hashesByGroupIdQueryOptions, imagesByHashesQueryOptions } from '@/stores/items/queries/images';
import { useEditStore, useFiltersStore } from '@/stores/stores';
import applyTagChanges from '@/tools/applyTagChanges';
import { isRGBNImage } from '@/tools/isRGBNImage';
import { type TagUpdates } from '@/tools/modifyTagChanges';
import sortBy from '@/tools/sortby';
import { type ImageUpdates } from '@/types/ImageActions';

interface BatchUpdateImagesParams {
  shouldUpdate: Record<keyof ImageUpdates | 'tags', boolean>;
  updates: ImageUpdates;
  tagChanges: TagUpdates;
}

interface UseBatchUpdateImages {
  batchUpdateImages: (options: BatchUpdateImagesParams) => void;
}

// Creates millisecond offsets (by image hash) which keep the images in order when they are all set to the same date.
// The original date has priority, images with identical dates keep their order of the current view.
const getDateOffsets = (images: Image[], viewHashes: string[], sortDirection: SortDirection): Map<string, number> => {
  const viewPositions = new Map(viewHashes.map((hash, index) => [hash, index]));
  const getViewPosition = ({ hash }: Image) => viewPositions.get(hash) ?? viewHashes.length;

  const imagesInViewOrder = [...images].sort((a, b) => getViewPosition(a) - getViewPosition(b));
  const imagesByDate = sortBy<Image>('created', sortDirection)(imagesInViewOrder);

  if (sortDirection === SortDirection.DESC) {
    imagesByDate.reverse();
  }

  return new Map(imagesByDate.map(({ hash }, index) => [hash, index]));
};

const useBatchUpdateImages = (): UseBatchUpdateImages => {
  const { editImages, cancelEditImages } = useEditStore();
  const { sortBy: sortByState } = useFiltersStore();
  const queryClient = useQueryClient();
  const { updateImages } = useStores();
  const { view } = useGalleryTreeContext();
  const { sort, filters } = useImageQueryParams();

  const sortFunc = useMemo<(i: Image[]) => Image[]>(() => {
    const [sortByKey, sortByDirection] = sortByState.split('_') as [keyof Image, SortDirection];
    return sortBy<Image>(sortByKey, sortByDirection);
  }, [sortByState]);

  const batchUpdateImages = useCallback(async ({ shouldUpdate, updates, tagChanges }: BatchUpdateImagesParams): Promise<void> => {
    const currentEditHashes: string[] = editImages?.batch || [];

    if (shouldUpdate && currentEditHashes?.length) {
      const { items: foundImages } = await queryClient.fetchQuery(imagesByHashesQueryOptions(currentEditHashes));

      const imagesInBatch = foundImages
        .filter((img): img is Image => Boolean(img));

      let dateOffsets = new Map<string, number>();

      if (shouldUpdate.created) {
        const { items: viewHashes } = view ?
          await queryClient.fetchQuery(hashesByGroupIdQueryOptions(view.id, false, sort, filters)) :
          { items: [] };

        dateOffsets = getDateOffsets(imagesInBatch, viewHashes, sort.direction);
      }

      const updatedImages = sortFunc(imagesInBatch)
        .map((updateImage, selectionIndex): Image => (
          UPDATATABLES.reduce((image: Image, updatable: ImageUpdatable): Image => {
            if (!shouldUpdate[updatable as keyof ImageUpdates]) {
              return image;
            }

            // First handle "common properties" ...
            switch (updatable) {
              case Updatable.TITLE: {
                return {
                  ...image,
                  title: updates.title.replace(/%(n+)/gi, (_, group) => (
                    (selectionIndex + 1)
                      .toString(10)
                      .padStart(group.length, '0')
                  )),
                };
              }

              case Updatable.TAGS: {
                const tags = applyTagChanges({
                  ...tagChanges,
                  initial: image.tags,
                });

                return {
                  ...image,
                  tags,
                };
              }

              case Updatable.ROTATION:
              case Updatable.MIRROR:
              case Updatable.LOCK_FRAME:
              case Updatable.FRAME:{
                return {
                  ...image,
                  [updatable]: updates[updatable],
                };
              }

              case Updatable.CREATED: {
                const dateObject = fromCreationDate(updates[updatable]);

                // Adding an offset to milliseconds to ensure proper sorting
                // see also src/hooks/useRunImport.ts which adds the index during import
                return {
                  ...image,
                  [updatable]: toCreationDate(dateObject.getTime() + (dateOffsets.get(image.hash) ?? 0)),
                };
              }

              default:
                break;
            }

            // ... then handle type-specific properties
            if (isRGBNImage(image)) {
              const img = image as RGBNImage;
              switch (updatable) {
                case Updatable.PALETTE: {
                  return {
                    ...img,
                    palette: updates.palette as RGBNPalette,
                  };
                }

                default:
                  return img;
              }
            } else {
              const img = image as MonochromeImage;
              switch (updatable) {
                case Updatable.PALETTE:
                case UpdatableMonochrome.FRAME_PALETTE:
                case UpdatableMonochrome.INVERT_FRAME_PALETTE:
                case UpdatableMonochrome.INVERT_PALETTE: {
                  return {
                    ...img,
                    [updatable]: updates[updatable],
                  };
                }

                default:
                  return img;
              }
            }

          }, updateImage)
        ));

      updateImages(updatedImages);
    }

    cancelEditImages();
  }, [cancelEditImages, editImages?.batch, filters, queryClient, sort, sortFunc, updateImages, view]);

  return { batchUpdateImages };
};

export default useBatchUpdateImages;

