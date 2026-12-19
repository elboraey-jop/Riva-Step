import { readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";

const hasEmulator = Boolean(process.env.FIRESTORE_EMULATOR_HOST);

function emulatorHostPort(): { host: string; port: number } {
  const raw = process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8080";
  const [host, port] = raw.split(":");
  return { host: host || "127.0.0.1", port: Number(port) || 8080 };
}

function validOrder(orderId: string) {
  return {
    id: orderId,
    createdAt: new Date().toISOString(),
    status: "new",
    source: "website",
    customerName: "Test Customer",
    customerPhone: "01012345678",
    governorate: "القاهرة",
    city: "مدينة نصر",
    address: "شارع تجريبي",
    paymentMethod: "cod",
    depositPaid: 0,
    items: [
      {
        productId: "bag-1",
        department: "bags",
        nameAr: "شنطة",
        nameEn: "Bag",
        image: "",
        variantLabel: "",
        qty: 1,
        price: 1450,
      },
    ],
    subtotal: 1450,
    discountAmount: 0,
    shippingFee: 50,
    total: 1500,
  };
}

describe.skipIf(!hasEmulator)("Firestore security rules", () => {
  let testEnv: RulesTestEnvironment;

  beforeAll(async () => {
    const { host, port } = emulatorHostPort();
    testEnv = await initializeTestEnvironment({
      projectId: "demo-riva-step",
      firestore: {
        host,
        port,
        rules: readFileSync(
          path.resolve(process.cwd(), "firestore.rules"),
          "utf8"
        ),
      },
    });
  });

  afterAll(async () => {
    await testEnv?.cleanup();
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
  });

  it("denies unauthenticated order reads and writes", async () => {
    const db = testEnv.unauthenticatedContext().firestore();
    await assertFails(db.doc("orders/RV-A001").get());
    await assertFails(db.doc("orders/RV-A001").set(validOrder("RV-A001")));
  });

  it("does not treat the legacy hardcoded UID as admin without a claim or admins doc", async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await ctx
        .firestore()
        .doc("orders/RV-A001")
        .set(validOrder("RV-A001"));
    });
    const db = testEnv
      .authenticatedContext("ZikKUcbtARhhd43lB6VxLC3uw273")
      .firestore();
    await assertFails(db.doc("orders/RV-A001").get());
    await assertFails(
      db.doc("orders/RV-A002").set(validOrder("RV-A002"))
    );
  });

  it("allows admins with the admin custom claim to read and write orders", async () => {
    const db = testEnv
      .authenticatedContext("admin-claim-user", { admin: true })
      .firestore();
    await assertSucceeds(db.doc("orders/RV-A001").set(validOrder("RV-A001")));
    await assertSucceeds(db.doc("orders/RV-A001").get());
  });

  it("allows admins registered in admins/{uid} to read and write orders", async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().doc("admins/admin-doc-user").set({ role: "admin" });
      await ctx
        .firestore()
        .doc("orders/RV-A001")
        .set(validOrder("RV-A001"));
    });
    const db = testEnv.authenticatedContext("admin-doc-user").firestore();
    await assertSucceeds(db.doc("orders/RV-A001").get());
    await assertSucceeds(db.doc("orders/RV-A002").set(validOrder("RV-A002")));
  });

  it("blocks regular authenticated users from admin collections", async () => {
    const db = testEnv.authenticatedContext("regular-user").firestore();
    await assertFails(db.doc("orders/RV-A001").get());
    await assertFails(db.doc("coupons/RIVA10").set({ code: "RIVA10" }));
    await assertFails(db.doc("messages/m1").get());
  });

  it("keeps products and config publicly readable but admin-only for writes", async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().doc("config/shipping").set({
        freeShippingEnabled: true,
        freeShippingThreshold: 2800,
        defaultFee: 90,
        estimatedDaysText: "2-4 days",
        governorates: [],
      });
    });
    const publicDb = testEnv.unauthenticatedContext().firestore();
    await assertSucceeds(publicDb.doc("config/shipping").get());
    await assertFails(
      publicDb.doc("config/shipping").set({
        freeShippingEnabled: false,
        freeShippingThreshold: 0,
        defaultFee: 0,
        estimatedDaysText: "",
        governorates: [],
      })
    );

    const adminDb = testEnv
      .authenticatedContext("admin-claim-user", { admin: true })
      .firestore();
    await assertSucceeds(
      adminDb.doc("config/shipping").set({
        freeShippingEnabled: false,
        freeShippingThreshold: 0,
        defaultFee: 0,
        estimatedDaysText: "x",
        governorates: [],
      })
    );
  });

  it("allows public messages create only as unread, and blocks public reads", async () => {
    const publicDb = testEnv.unauthenticatedContext().firestore();
    await assertSucceeds(
      publicDb.doc("messages/m1").set({
        id: "m1",
        name: "Test User",
        phone: "01012345678",
        message: "Hello there",
        createdAt: new Date().toISOString(),
        read: false,
      })
    );
    await assertFails(publicDb.doc("messages/m1").get());
    await assertFails(
      publicDb.doc("messages/m2").set({
        id: "m2",
        name: "Test User",
        phone: "01012345678",
        message: "Hello there",
        createdAt: new Date().toISOString(),
        read: true,
      })
    );
  });
});
