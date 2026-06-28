const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');

const UPLOAD_ROOT = path.join(__dirname, '../../uploads/checkpoint-evidence');

const EVIDENCE_CHECKPOINT_DESCRIPTIONS = new Set([
  'arived_on_boarding_area',
  'arived_on_dropoff_area',
]);

async function saveCheckpointEvidenceFiles(reservaId, checkpointId, files = []) {
  if (!files.length) return [];

  const dir = path.join(UPLOAD_ROOT, String(reservaId), String(checkpointId));
  await fs.mkdir(dir, { recursive: true });

  const saved = [];
  for (const file of files) {
    if (!file?.buffer?.length) continue;
    const name = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}.jpg`;
    await fs.writeFile(path.join(dir, name), file.buffer);
    saved.push({
      url: `/api/uploads/checkpoint-evidence/${reservaId}/${checkpointId}/${name}`,
      attached: true,
      original_name: file.originalname || name,
    });
  }
  return saved;
}

function resolveEvidenceCheckpointIndex(checkpoints, activeIndex) {
  const finished = checkpoints[activeIndex];
  const started = checkpoints[activeIndex + 1];

  if (started && EVIDENCE_CHECKPOINT_DESCRIPTIONS.has(started.description)) {
    return activeIndex + 1;
  }
  if (finished && EVIDENCE_CHECKPOINT_DESCRIPTIONS.has(finished.description)) {
    return activeIndex;
  }
  return activeIndex;
}

async function attachEvidenceToCheckpoint(checkpoints, activeIndex, reservaId, files) {
  if (!files?.length) return checkpoints;

  const targetIndex = resolveEvidenceCheckpointIndex(checkpoints, activeIndex);
  const target = checkpoints[targetIndex];
  const saved = await saveCheckpointEvidenceFiles(reservaId, target.id, files);

  if (!saved.length) return checkpoints;

  const next = [...checkpoints];
  next[targetIndex] = {
    ...target,
    evidence: [...(target.evidence || []), ...saved],
    updated_at: new Date().toISOString(),
  };
  return next;
}

function resolveEvidenceFilePath(reservaId, checkpointId, filename) {
  const safeName = path.basename(filename);
  const filePath = path.join(UPLOAD_ROOT, String(reservaId), String(checkpointId), safeName);
  const resolvedRoot = path.resolve(UPLOAD_ROOT);
  const resolvedFile = path.resolve(filePath);
  if (!resolvedFile.startsWith(resolvedRoot)) return null;
  return resolvedFile;
}

module.exports = {
  EVIDENCE_CHECKPOINT_DESCRIPTIONS,
  attachEvidenceToCheckpoint,
  resolveEvidenceFilePath,
  saveCheckpointEvidenceFiles,
};
