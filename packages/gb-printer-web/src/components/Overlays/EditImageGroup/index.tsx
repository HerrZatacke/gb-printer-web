import Button from '@mui/material/Button';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import { useTranslations } from 'next-intl';
import React from 'react';
import CreationDatePicker from '@/components/CreationDatePicker';
import Debug from '@/components/Debug';
import useEditImageGroup, { NEW_GROUP } from '@/hooks/useEditImageGroup';
import Lightbox from '../../Lightbox';

function EditImageGroup() {
  const t = useTranslations('EditImageGroup');
  const {
    editId,
    absoluteSlug,
    possibleParents,
    slug,
    title,
    created,
    isFavourite,
    canEdit,
    canConfirm,
    canMove,
    slugIsInUse,
    slugWasChanged,
    parentSlug,
    selectionCount,
    setSlug,
    setTitle,
    setCreated,
    setIsFavourite,
    setParentSlug,
    confirm,
    move,
    cancelEditImageGroup,
  } = useEditImageGroup();

  if (!canEdit) {
    return null;
  }

  return (
    <Lightbox
      confirm={confirm}
      canConfirm={canConfirm}
      header={editId !== NEW_GROUP ?
        t('dialogHeader', { title: title ? `"${title}"` : '' }) :
        t('createNewGroupDialogHeader', { count: selectionCount })}
      deny={cancelEditImageGroup}
      contentWidth="auto"
      actionButtons={possibleParents.length > 1 && editId === NEW_GROUP && (
        <Button
          disabled={!canMove}
          onClick={move}
          variant="contained"
          color="secondary"
        >
          {t('moveSelectedImages', { count: selectionCount })}
        </Button>
      )}
    >
      <Stack
        direction="column"
        sx={{
          gap: 4,
        }}
      >
        { editId && (
          <>
            <TextField
              label={t('title')}
              size="small"
              type="text"
              value={title}
              onChange={(ev) => setTitle(ev.target.value)}
            />
            { editId !== NEW_GROUP && (
              <CreationDatePicker
                label={t('dateTime')}
                created={created}
                updateCreated={setCreated}
              />
            ) }
            <FormControlLabel
              label={t('favourite')}
              control={(
                <Switch
                  checked={isFavourite}
                  onChange={({ target }) => {
                    setIsFavourite(target.checked);
                  }}
                />
              )}
            />
            <TextField
              label={t('pathSegment')}
              size="small"
              type="text"
              value={slug}
              onChange={(ev) => setSlug(ev.target.value)}
              helperText={
                slugIsInUse ?
                  t(slugWasChanged ? 'pathInUse' : 'path', { path: absoluteSlug }) :
                  t('path', { path: absoluteSlug })
              }
              error={!canConfirm}
            />
            { possibleParents.length > 1 && (
              <TextField
                label={t('parentGroup')}
                size="small"
                select
                onChange={(ev) => setParentSlug(ev.target.value)}
                value={parentSlug}
              >
                { possibleParents.map(({ value, name }) => (
                  <MenuItem key={value} value={value}>{ name }</MenuItem>
                )) }
              </TextField>
            ) }
            <Debug text={JSON.stringify({ editId, absoluteSlug, slug, parentSlug, canConfirm, slugIsInUse }, null, 2)} />
          </>
        )}
      </Stack>
    </Lightbox>
  );
}

export default EditImageGroup;
