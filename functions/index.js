const { onSchedule } = require("firebase-functions/v2/scheduler");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, Timestamp } = require("firebase-admin/firestore");

initializeApp();
const db = getFirestore();

// Runs every 5 minutes. Ended sessions become eligible 2 hours after END SESSION.
exports.cleanupEndedSessions = onSchedule("every 5 minutes", async () => {
  const now = Timestamp.now();
  const expired = await db.collection("sessions")
    .where("status", "==", "ended")
    .where("deleteAfter", "<=", now)
    .limit(100)
    .get();

  for (const session of expired.docs) {
    const id = session.id;
    for (const subcollection of ["songs", "messages", "members"]) {
      let batch;
      while (true) {
        const docs = await db.collection("sessions").doc(id)
          .collection(subcollection).limit(400).get();
        if (docs.empty) break;
        batch = db.batch();
        docs.docs.forEach(d => batch.delete(d.ref));
        await batch.commit();
        if (docs.size < 400) break;
      }
    }
    await session.ref.delete();
  }
});