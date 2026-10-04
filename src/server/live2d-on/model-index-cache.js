import {
  getHaneokaLive2DIndex,
  getHaneokaModelsForCharacter,
  isHaneokaOnSourceEnabled,
} from "./haneoka";
import {
  isOnModelForCharacter,
  toOnLive2DModelEntry,
} from "./remote";
import { getOnLive2DCharacters } from "./character-list";
import { getOnLive2DInfoIndex } from "./info-index-cache";
import { getOnLive2DModelDescriptor } from "./model-descriptor-cache";

const CACHE_DURATION = 60 * 1000;

const characterIndexCache = new Map();

export async function getOnLive2DModelIndex(characterId) {
  const { characters } = await getOnLive2DCharacters();
  const character = characters.find((entry) => entry.id === characterId);
  if (!character) {
    throw Object.assign(new Error("Unsupported ON character ID"), { status: 400 });
  }

  const now = Date.now();
  const cached = characterIndexCache.get(characterId);
  if (cached && now - cached.fetchedAt <= CACHE_DURATION) {
    return cached;
  }

  if (isHaneokaOnSourceEnabled()) {
    const index = await getHaneokaLive2DIndex();
    const nextCache = {
      characterId,
      character,
      models: getHaneokaModelsForCharacter(index, characterId),
      fetchedAt: index.fetchedAt,
    };
    characterIndexCache.set(characterId, nextCache);
    return nextCache;
  }

  const info = await getOnLive2DInfoIndex();
  const candidateModels = info.modelDirectories
    .filter((modelDirectory) => isOnModelForCharacter(modelDirectory, character))
    .sort((a, b) => a.localeCompare(b))
    .map(toOnLive2DModelEntry);
  const checkedModels = await Promise.all(
    candidateModels.map(async (model) => {
      try {
        await getOnLive2DModelDescriptor(model.id);
        return model;
      } catch (error) {
        if (error.status === 404) return null;
        throw error;
      }
    }),
  );
  const models = checkedModels.filter(Boolean);

  const nextCache = {
    characterId,
    character,
    models,
    fetchedAt: now,
    infoFetchedAt: info.fetchedAt,
  };

  characterIndexCache.set(characterId, nextCache);
  return nextCache;
}
