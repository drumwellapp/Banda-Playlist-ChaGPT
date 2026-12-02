const { onSchedule } = require("firebase-functions/v2/scheduler");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, Timestamp } = require("firebase-admin/firestore");

initializeApp();
const db = getFirestore();

// Every 5 minutes: expire member songs after two hours using server time,
// then remove ended sessions two hours after the owner ends them.
exports.cleanupExpiredContent = onSchedule("every 5 minutes", async () => {
  const now = Timestamp.now();
  const twoHoursAgo = Timestamp.fromMillis(now.toMillis() - 2 * 60 * 60 * 1000);

  // Only temporary songs are selected; permanent owner songs are untouched.
  while (true) {
    const expiredSongs = await db.collectionGroup("songs")
      .where("isTemporary", "==", true)
      .where("createdAt", "<=", twoHoursAgo)
      .limit(400)
      .get();

    if (expiredSongs.empty) break;
    const batch = db.batch();
    expiredSongs.docs.forEach(song => batch.delete(song.ref));
    await batch.commit();
    if (expiredSongs.size < 400) break;
  }

  const expiredSessions = await db.collection("sessions")
    .where("status", "==", "ended")
    .where("deleteAfter", "<=", now)
    .limit(100)
    .get();

  for (const session of expiredSessions.docs) {
    const id = session.id;
    for (const subcollection of ["songs", "messages", "members"]) {
      while (true) {
        const docs = await db.collection("sessions").doc(id)
          .collection(subcollection).limit(400).get();
        if (docs.empty) break;
        const batch = db.batch();
        docs.docs.forEach(d => batch.delete(d.ref));
        await batch.commit();
        if (docs.size < 400) break;
      }
    }
    await session.ref.delete();
  }
});
