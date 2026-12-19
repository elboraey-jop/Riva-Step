import {
  addDays,
  differenceInCalendarDays,
  eachDayOfInterval,
  eachMonthOfInterval,
  eachWeekOfInterval,
  endOfDay,
  endOfMonth,
  startOfDay,
  startOfMonth,
  subDays,
} from "date-fns";
import { ORDER_STATUS_META } from "@/data/seed";
import type { ProductPerfRow } from "@/components/admin/analytics/ProductAnalyticsTable";
import type {
  ContactMessage,
  Coupon,
  CustomerReview,
  Department,
  Order,
  OrderItem,
  OrderSource,
  PaymentMethod,
  Product,
} from "@/types/store";
import {
  COLORS,
  PAYMENT_META,
  RANGE_OPTIONS,
  SOURCE_META,
  STATUS_COLORS,
  STATUS_ORDER,
  WEEKDAYS,
  dayKey,
  fullDateFmt,
  getDelta,
  itemsOf,
  monthYearFmt,
  orderDate,
  shortDateFmt,
  type Bucket,
  type RangeKey,
} from "./analyticsUtils";

export interface AnalyticsStatsInput {
  orders: Order[];
  products: Product[];
  coupons: Coupon[];
  reviews: CustomerReview[];
  messages: ContactMessage[];
  rangeKey: RangeKey;
}

export function computeAnalyticsStats({
  orders,
  products,
  coupons,
  reviews,
  messages,
  rangeKey,
}: AnalyticsStatsInput) {
    const now = new Date();
    const rangeEnd = endOfDay(now);

    const allDates = orders
      .map(orderDate)
      .filter((d): d is Date => Boolean(d));

    let rangeStart: Date;
    if (rangeKey === "all") {
      rangeStart = allDates.length
        ? startOfDay(
            new Date(Math.min(...allDates.map((d) => d.getTime())))
          )
        : startOfDay(subDays(now, 29));
    } else {
      const days = RANGE_OPTIONS.find((r) => r.key === rangeKey)?.days ?? 30;
      rangeStart = startOfDay(subDays(now, days - 1));
    }

    const inRange = orders.filter((o) => {
      const d = orderDate(o);
      return Boolean(d && d >= rangeStart && d <= rangeEnd);
    });

    const validOrders = inRange.filter((o) => o.status !== "cancelled");
    const cancelledOrders = inRange.filter((o) => o.status === "cancelled");

    const hasPrevious = rangeKey !== "all";
    let prevStart: Date | null = null;
    let prevEnd: Date | null = null;
    let prevOrders: Order[] = [];
    if (hasPrevious) {
      const days = RANGE_OPTIONS.find((r) => r.key === rangeKey)?.days ?? 30;
      prevStart = startOfDay(subDays(rangeStart, days));
      prevEnd = endOfDay(subDays(rangeStart, 1));
      prevOrders = orders.filter((o) => {
        const d = orderDate(o);
        return Boolean(d && prevStart && prevEnd && d >= prevStart && d <= prevEnd);
      });
    }
    const prevValidOrders = prevOrders.filter((o) => o.status !== "cancelled");

    const revenue = validOrders.reduce((s, o) => s + (o.total || 0), 0);
    const ordersCount = validOrders.length;
    const units = validOrders.reduce(
      (s, o) => s + itemsOf(o).reduce((x, it) => x + (it.qty || 0), 0),
      0
    );
    const aov = ordersCount > 0 ? revenue / ordersCount : 0;
    const maxOrderTotal = validOrders.reduce(
      (m, o) => Math.max(m, o.total || 0),
      0
    );
    const deliveredCount = validOrders.filter(
      (o) => o.status === "delivered"
    ).length;
    const newCount = inRange.filter((o) => o.status === "new").length;

    const subtotalTotal = validOrders.reduce(
      (s, o) => s + (o.subtotal || 0),
      0
    );
    const totalDiscount = validOrders.reduce(
      (s, o) => s + (o.discountAmount || 0),
      0
    );
    const shippingCollected = validOrders.reduce(
      (s, o) => s + (o.shippingFee || 0),
      0
    );
    const discountRate =
      subtotalTotal > 0 ? (totalDiscount / subtotalTotal) * 100 : 0;
    const cancelRate =
      inRange.length > 0 ? (cancelledOrders.length / inRange.length) * 100 : 0;
    const avgItemsPerOrder = ordersCount > 0 ? units / ordersCount : 0;

    const prevRevenue = prevValidOrders.reduce(
      (s, o) => s + (o.total || 0),
      0
    );
    const prevOrdersCount = prevValidOrders.length;
    const prevUnits = prevValidOrders.reduce(
      (s, o) => s + itemsOf(o).reduce((x, it) => x + (it.qty || 0), 0),
      0
    );
    const prevAov = prevOrdersCount > 0 ? prevRevenue / prevOrdersCount : 0;

    // Time buckets
    const daysCount = differenceInCalendarDays(rangeEnd, rangeStart) + 1;
    type BucketDef = Omit<Bucket, "revenue" | "orders" | "units"> & {
      start: Date;
      end: Date;
    };
    let defs: BucketDef[] = [];
    if (daysCount <= 45) {
      defs = eachDayOfInterval({ start: rangeStart, end: rangeEnd }).map(
        (d) => ({
          key: dayKey(d),
          label: shortDateFmt.format(d),
          fullLabel: fullDateFmt.format(d),
          start: startOfDay(d),
          end: endOfDay(d),
        })
      );
    } else if (daysCount <= 370) {
      const weeks = eachWeekOfInterval(
        { start: rangeStart, end: rangeEnd },
        { weekStartsOn: 6 }
      );
      defs = weeks.map((w, i) => {
        const s = startOfDay(w) < rangeStart ? rangeStart : startOfDay(w);
        const weekEnd = endOfDay(addDays(w, 6));
        const e = weekEnd > rangeEnd ? rangeEnd : weekEnd;
        return {
          key: `w-${i}`,
          label: shortDateFmt.format(s),
          fullLabel: `${shortDateFmt.format(s)} – ${shortDateFmt.format(e)}`,
          start: s,
          end: e,
        };
      });
    } else {
      const months = eachMonthOfInterval({ start: rangeStart, end: rangeEnd });
      defs = months.map((m, i) => {
        const ms = startOfMonth(m);
        const me = endOfMonth(m);
        const s = ms < rangeStart ? rangeStart : ms;
        const e = me > rangeEnd ? rangeEnd : me;
        return {
          key: `m-${i}`,
          label: monthYearFmt.format(s),
          fullLabel: monthYearFmt.format(s),
          start: s,
          end: e,
        };
      });
    }

    const buckets: Bucket[] = defs.map((d) => ({
      key: d.key,
      label: d.label,
      fullLabel: d.fullLabel,
      revenue: 0,
      orders: 0,
      units: 0,
    }));

    for (const o of validOrders) {
      const d = orderDate(o);
      if (!d) continue;
      const bucket = defs.find(
        (b) =>
          d >= b.start &&
          d <= b.end &&
          buckets.some((x) => x.key === b.key)
      );
      if (!bucket) continue;
      const target = buckets.find((x) => x.key === bucket.key);
      if (!target) continue;
      target.revenue += o.total || 0;
      target.orders += 1;
      target.units += itemsOf(o).reduce((s, it) => s + (it.qty || 0), 0);
    }

    // Department split + product sales
    let bagsRevenue = 0;
    let shoesRevenue = 0;
    let bagsUnits = 0;
    let shoesUnits = 0;
    const salesMap = new Map<
      string,
      {
        qty: number;
        revenue: number;
        orders: Set<string>;
        meta?: OrderItem;
      }
    >();

    for (const o of validOrders) {
      for (const it of itemsOf(o)) {
        const lineRevenue = (it.price || 0) * (it.qty || 0);
        if (it.department === "bags") {
          bagsRevenue += lineRevenue;
          bagsUnits += it.qty || 0;
        } else {
          shoesRevenue += lineRevenue;
          shoesUnits += it.qty || 0;
        }
        const entry = salesMap.get(it.productId) ?? {
          qty: 0,
          revenue: 0,
          orders: new Set<string>(),
          meta: it,
        };
        entry.qty += it.qty || 0;
        entry.revenue += lineRevenue;
        entry.orders.add(o.id);
        salesMap.set(it.productId, entry);
      }
    }

    const itemRevenueTotal = bagsRevenue + shoesRevenue;
    const bagsPct =
      itemRevenueTotal > 0 ? (bagsRevenue / itemRevenueTotal) * 100 : 0;
    const shoesPct =
      itemRevenueTotal > 0 ? (shoesRevenue / itemRevenueTotal) * 100 : 100 - bagsPct;
    const deptData = [
      {
        key: "bags" as Department,
        name: "الشنط",
        value: bagsRevenue,
        units: bagsUnits,
        percent: bagsPct,
        fill: COLORS.burgundy,
      },
      {
        key: "shoes" as Department,
        name: "الشوزات",
        value: shoesRevenue,
        units: shoesUnits,
        percent: shoesPct,
        fill: COLORS.gold,
      },
    ];

    const productById = new Map(products.map((p) => [p.id, p]));
    const productRows: ProductPerfRow[] = products.map((p) => {
      const sale = salesMap.get(p.id);
      return {
        id: p.id,
        nameAr: p.nameAr || "",
        nameEn: p.nameEn || "",
        image: p.images?.[0] || p.cutoutImage || "",
        department: p.department,
        brand: p.brand || "",
        sku: p.sku || "",
        price: p.price || 0,
        stock: p.stock || 0,
        active: Boolean(p.active),
        units: sale?.qty ?? 0,
        revenue: sale?.revenue ?? 0,
        ordersCount: sale?.orders.size ?? 0,
        share:
          itemRevenueTotal > 0 && sale
            ? (sale.revenue / itemRevenueTotal) * 100
            : 0,
      };
    });

    for (const [id, sale] of salesMap.entries()) {
      if (productById.has(id)) continue;
      const meta = sale.meta;
      productRows.push({
        id,
        nameAr: meta?.nameAr || "",
        nameEn: meta?.nameEn || "",
        image: meta?.image || "",
        department: meta?.department || "shoes",
        brand: "",
        sku: "",
        price: sale.qty > 0 ? sale.revenue / sale.qty : meta?.price || 0,
        stock: 0,
        active: false,
        units: sale.qty,
        revenue: sale.revenue,
        ordersCount: sale.orders.size,
        share:
          itemRevenueTotal > 0 ? (sale.revenue / itemRevenueTotal) * 100 : 0,
      });
    }

    productRows.sort(
      (a, b) =>
        b.revenue - a.revenue ||
        b.units - a.units ||
        (a.nameEn || a.nameAr).localeCompare(b.nameEn || b.nameAr)
    );
    const topProducts = productRows.filter((r) => r.units > 0).slice(0, 5);

    // Weekdays
    const weekdayMap = new Map<number, { revenue: number; orders: number }>();
    WEEKDAYS.forEach((w) => weekdayMap.set(w.day, { revenue: 0, orders: 0 }));
    for (const o of validOrders) {
      const d = orderDate(o);
      if (!d) continue;
      const entry = weekdayMap.get(d.getDay());
      if (!entry) continue;
      entry.revenue += o.total || 0;
      entry.orders += 1;
    }
    const weekdayData = WEEKDAYS.map((w) => ({
      day: w.day,
      label: w.label,
      revenue: weekdayMap.get(w.day)?.revenue ?? 0,
      orders: weekdayMap.get(w.day)?.orders ?? 0,
    }));

    // Statuses
    const statusData = STATUS_ORDER.map((status) => {
      const count = inRange.filter((o) => o.status === status).length;
      return {
        status,
        name: ORDER_STATUS_META[status].labelAr,
        value: count,
        fill: STATUS_COLORS[status],
      };
    });

    // Governorates
    const govMap = new Map<string, { orders: number; revenue: number }>();
    for (const o of validOrders) {
      const name = (o.governorate || "غير محدد").trim() || "غير محدد";
      const entry = govMap.get(name) ?? { orders: 0, revenue: 0 };
      entry.orders += 1;
      entry.revenue += o.total || 0;
      govMap.set(name, entry);
    }
    const govList = Array.from(govMap.entries())
      .map(([name, v]) => ({ name, orders: v.orders, revenue: v.revenue }))
      .sort((a, b) => b.revenue - a.revenue);
    const topGovs = govList.slice(0, 6);
    const maxGovRevenue = topGovs[0]?.revenue ?? 0;

    // Sources + payments
    const sourceData = (Object.keys(SOURCE_META) as OrderSource[])
      .map((key) => {
        const matched = validOrders.filter((o) => o.source === key);
        return {
          key,
          label: SOURCE_META[key].label,
          color: SOURCE_META[key].color,
          count: matched.length,
          revenue: matched.reduce((s, o) => s + (o.total || 0), 0),
        };
      })
      .sort((a, b) => b.count - a.count);

    const paymentData = (Object.keys(PAYMENT_META) as PaymentMethod[])
      .map((key) => {
        const matched = validOrders.filter((o) => o.paymentMethod === key);
        return {
          key,
          label: PAYMENT_META[key].label,
          color: PAYMENT_META[key].color,
          count: matched.length,
          revenue: matched.reduce((s, o) => s + (o.total || 0), 0),
        };
      })
      .sort((a, b) => b.count - a.count);

    // Customers
    const customerMap = new Map<
      string,
      { name: string; phone: string; orders: number; spent: number }
    >();
    for (const o of validOrders) {
      const key = (o.customerPhone || o.customerName || o.id).trim();
      const entry = customerMap.get(key) ?? {
        name: o.customerName || "عميل",
        phone: o.customerPhone || "",
        orders: 0,
        spent: 0,
      };
      entry.orders += 1;
      entry.spent += o.total || 0;
      customerMap.set(key, entry);
    }
    const customers = Array.from(customerMap.values()).sort(
      (a, b) => b.spent - a.spent
    );
    const uniqueCustomers = customers.length;
    const repeatCustomers = customers.filter((c) => c.orders > 1).length;
    const topCustomers = customers.slice(0, 5);

    // Coupons
    const activeCouponsCount = coupons.filter((c) => c.active).length;
    const couponOrdersCount = validOrders.filter((o) =>
      Boolean(o.promoCode && o.promoCode.trim())
    ).length;
    const couponStats = coupons
      .map((c) => {
        const code = c.code.toUpperCase();
        const matched = validOrders.filter(
          (o) => (o.promoCode || "").trim().toUpperCase() === code
        );
        const rangeRevenue = matched.reduce((s, o) => s + (o.total || 0), 0);
        const rangeDiscount = matched.reduce(
          (s, o) => s + (o.discountAmount || 0),
          0
        );
        const expired = Boolean(
          c.expiresAt && new Date(c.expiresAt).getTime() < now.getTime()
        );
        const exhausted = c.maxUses > 0 && c.usedCount >= c.maxUses;
        let statusLabel = "نشط";
        let statusTone = "emerald";
        if (!c.active) {
          statusLabel = "موقوف";
          statusTone = "stone";
        } else if (expired) {
          statusLabel = "منتهي";
          statusTone = "red";
        } else if (exhausted) {
          statusLabel = "مكتمل";
          statusTone = "amber";
        }
        const usagePct =
          c.maxUses > 0
            ? Math.min(100, Math.round((c.usedCount / c.maxUses) * 100))
            : c.usedCount > 0
              ? 100
              : 0;
        return {
          ...c,
          rangeOrders: matched.length,
          rangeRevenue,
          rangeDiscount,
          statusLabel,
          statusTone,
          usagePct,
        };
      })
      .sort((a, b) => {
        const rank = (s: string) =>
          s === "نشط" ? 0 : s === "مكتمل" ? 1 : s === "منتهي" ? 2 : 3;
        return rank(a.statusLabel) - rank(b.statusLabel) || b.usedCount - a.usedCount;
      });

    // Inventory
    const lowStock = products
      .filter((p) => p.stock <= 10)
      .sort((a, b) => a.stock - b.stock);
    const outOfStock = products.filter((p) => p.stock <= 0).length;
    const stockUnits = products.reduce((s, p) => s + (p.stock || 0), 0);
    const stockValue = products
      .filter((p) => p.active)
      .reduce((s, p) => s + (p.price || 0) * (p.stock || 0), 0);

    // Reviews
    const avgRating =
      reviews.length > 0
        ? reviews.reduce((s, r) => s + (r.rating || 0), 0) / reviews.length
        : 0;
    const activeReviewsCount = reviews.filter((r) => r.active).length;
    const ratingDist = [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: reviews.filter((r) => Math.round(r.rating || 0) === star).length,
    }));
    const latestReviews = [...reviews]
      .sort(
        (a, b) =>
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime()
      )
      .slice(0, 2);

    // Messages
    const unreadMessages = messages.filter((m) => !m.read).length;
    const rangeMessages = messages.filter((m) => {
      const d = new Date(m.createdAt);
      return !Number.isNaN(d.getTime()) && d >= rangeStart && d <= rangeEnd;
    });
    const latestMessages = [...messages]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      .slice(0, 3);

    // Peak hour
    const hourMap = new Map<number, number>();
    for (const o of validOrders) {
      const d = orderDate(o);
      if (!d) continue;
      const h = d.getHours();
      hourMap.set(h, (hourMap.get(h) ?? 0) + 1);
    }
    let peakHour: number | null = null;
    let peakHourCount = 0;
    hourMap.forEach((count, hour) => {
      if (count > peakHourCount) {
        peakHour = hour;
        peakHourCount = count;
      }
    });

    // Best insights
    const bestBucket = buckets.reduce<Bucket | null>(
      (best, b) => (b.revenue > (best?.revenue ?? 0) ? b : best),
      null
    );
    const bestWeekday = weekdayData.reduce<{
      day: number;
      label: string;
      revenue: number;
      orders: number;
    } | null>(
      (best, d) => (d.revenue > (best?.revenue ?? 0) ? d : best),
      null
    );
    const topProduct = topProducts[0] ?? null;
    const topGov = topGovs[0] ?? null;

    // Sparklines
    const sparkRevenue = buckets.map((b) => ({ v: b.revenue }));
    const sparkOrders = buckets.map((b) => ({ v: b.orders }));
    const sparkAov = buckets.map((b) => ({
      v: b.orders > 0 ? b.revenue / b.orders : 0,
    }));
    const sparkUnits = buckets.map((b) => ({ v: b.units }));

    const periodLabel = `${shortDateFmt.format(rangeStart)} – ${shortDateFmt.format(now)}`;
    const prevLabel =
      prevStart && prevEnd
        ? `${shortDateFmt.format(prevStart)} – ${shortDateFmt.format(prevEnd)}`
        : "";

    return {
      rangeStart,
      rangeEnd,
      now,
      periodLabel,
      prevLabel,
      hasPrevious,
      inRange,
      validOrders,
      cancelledOrders,
      revenue,
      ordersCount,
      units,
      aov,
      maxOrderTotal,
      deliveredCount,
      newCount,
      subtotalTotal,
      totalDiscount,
      shippingCollected,
      discountRate,
      cancelRate,
      avgItemsPerOrder,
      deltaRevenue: getDelta(revenue, prevRevenue, hasPrevious),
      deltaOrders: getDelta(ordersCount, prevOrdersCount, hasPrevious),
      deltaAov: getDelta(aov, prevAov, hasPrevious),
      deltaUnits: getDelta(units, prevUnits, hasPrevious),
      buckets,
      sparkRevenue,
      sparkOrders,
      sparkAov,
      sparkUnits,
      bagsRevenue,
      shoesRevenue,
      bagsUnits,
      shoesUnits,
      bagsPct,
      shoesPct,
      itemRevenueTotal,
      deptData,
      productRows,
      topProducts,
      weekdayData,
      statusData,
      govList,
      topGovs,
      maxGovRevenue,
      sourceData,
      paymentData,
      uniqueCustomers,
      repeatCustomers,
      topCustomers,
      activeCouponsCount,
      couponOrdersCount,
      couponStats,
      lowStock,
      outOfStock,
      stockUnits,
      stockValue,
      avgRating,
      activeReviewsCount,
      ratingDist,
      latestReviews,
      unreadMessages,
      rangeMessagesCount: rangeMessages.length,
      latestMessages,
      peakHour,
      peakHourCount,
      bestBucket,
      bestWeekday,
      topProduct,
      topGov,
    };
}

export type AnalyticsStats = ReturnType<typeof computeAnalyticsStats>;
