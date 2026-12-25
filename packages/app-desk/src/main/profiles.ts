import { client, rowsOf } from './apps.js';

export type { Profile };
export { loadProfile, savePicture, saveProfileName };

/** What the shell and the apps show of an account. */
type Profile = {
  name: string;
  /** The URL of a picture; `''`: none. */
  picture: string;
};

/** The bucket of the profiles' pictures, public; a user's are in the folder of their id. */
const BUCKET = 'avatars';

async function loadProfile(userId: string): Promise<Profile> {
  const rows = rowsOf(await client().from('profiles').select('name, picture').eq('user_id', userId));

  return { name: (rows[0]?.name as string | undefined) ?? '', picture: (rows[0]?.picture as string | undefined) ?? '' };
}

async function saveProfileName(userId: string, name: string): Promise<void> {
  rowsOf(await client().from('profiles').update({ name }).eq('user_id', userId).select('user_id'));
}

/** A new picture of the user's profile, or none (`null`); what was there before is removed. */
async function savePicture(userId: string, file: File | null): Promise<void> {
  const bucket = client().storage.from(BUCKET);
  const before = await bucket.list(userId);
  let picture = '';

  if (file) {
    // A new name each time: the URL changes, so no browser shows the picture before.
    const path = `${userId}/${crypto.randomUUID()}`;
    const { error } = await bucket.upload(path, file, { contentType: file.type });

    if (error) {
      throw new Error(error.message);
    }

    picture = bucket.getPublicUrl(path).data.publicUrl;
  }

  rowsOf(await client().from('profiles').update({ picture }).eq('user_id', userId).select('user_id'));

  if (before.data && before.data.length > 0) {
    await bucket.remove(before.data.map(({ name }) => `${userId}/${name}`));
  }
}
