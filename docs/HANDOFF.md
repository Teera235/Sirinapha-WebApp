# SIRINAPHA — Developer Handoff

อัปเดตล่าสุด: 15 กันยายน 2026

## สถานะปัจจุบัน

แอปเป็น frontend demo แบบ mobile-first ใช้ข้อมูลทะเลสังเคราะห์และเก็บข้อมูลผู้ใช้ใน IndexedDB ของเบราว์เซอร์ ยังไม่มี backend, ระบบบัญชี, server sync, push notification หรือข้อมูลเดินเรือ/กฎหมายจริง

## สิ่งที่ทำในรอบล่าสุด

- คืนหน้าเข้าสู่ระบบตามดีไซน์ต้นฉบับและคงทางเข้าโหมดตัวอย่าง
- เปลี่ยนแผนที่กลับมาใช้ MapLibre แบบ lazy-loaded พร้อมแผนที่อ่าวไทยสังเคราะห์ แนวชายฝั่ง น้ำตื้น และชั้นข้อมูลเดิม
- จัด bottom navigation เหลือ 4 เมนูหลัก: แผนที่, จุดของฉัน, บันทึกจับปลา และเพิ่มเติม
- แยกโปรไฟล์ออกจากการตั้งค่า แล้วจัดหน้าเพิ่มเติมเป็นหมวดทั่วไป เครื่องมือ/ข้อมูล และช่วยเหลือ
- เพิ่มหน้าคำนวณน้ำมัน ข้อมูลออฟไลน์ สำรองข้อมูล คู่มือ และข้อมูล/ความเป็นส่วนตัว
- ปุ่มสำรองข้อมูลดาวน์โหลดจุด ประวัติการจับ และ preferences เป็น JSON ได้จริง
- สวิตช์จุดแจ้งเตือนมีผลกับ unread badge บนหน้าแผนที่
- ปรับ design tokens เป็น deep navy + aqua/teal และรองรับ light/dark theme
- Bundle `Noto Sans Thai Variable` ในแอป จึงแสดงผลสม่ำเสมอและไม่ต้องโหลดฟอนต์จากภายนอก

## คำสั่งพัฒนา

```bash
npm install
npm run dev
npm run check
```

`npm run check` รัน ESLint, Vitest และ production build ต่อกัน ปัจจุบันทดสอบผ่าน 10 รายการ

## จุดสำคัญในโค้ด

- `src/App.tsx` — app shell, navigation, screens และ local workflows
- `src/MarineMap.tsx` — MapLibre และ geographic fixtures
- `src/storage.ts` — IndexedDB repository และ outbox contract
- `src/marine.ts` — metadata/sample service ของชั้นข้อมูลทะเล
- `src/styles.css` — semantic tokens, themes และ responsive UI
- `design-system/sirinapha/pages/app.md` — design direction ล่าสุด

## ข้อจำกัดที่ต้องคงความซื่อสัตย์ใน UI

- ห้ามสื่อว่าข้อมูลทะเล ขอบเขต หรือการแจ้งเตือนเป็นข้อมูลสด
- ห้ามใช้แผนที่สังเคราะห์นี้สำหรับการเดินเรือหรืออ้างอิงกฎหมาย
- ข้อมูลใน IndexedDB อาจหายเมื่อผู้ใช้ล้างข้อมูลเว็บไซต์
- offline package ปัจจุบันเป็น verified demo record ไม่ใช่ชุด tile/forecast จากผู้ให้บริการจริง

## งานถัดไปที่แนะนำ

1. กำหนด backend/auth provider และ API contract ก่อนเปิดระบบบัญชีหรือ sync
2. เลือกผู้ให้บริการข้อมูลทะเลจริง พร้อมเงื่อนไข license, update time และ failure state
3. เพิ่ม import/restore ของไฟล์ backup หลังออกแบบ validation และ conflict handling
4. เพิ่ม end-to-end tests สำหรับบันทึกจุด บันทึกการจับ ดาวน์โหลด offline package และ backup
5. วัด performance ของ MapLibre chunk; ตัวแผนที่ถูกแยกโหลดแล้วแต่ production build ยังแจ้ง chunk เกิน 500 kB

## การตรวจล่าสุด

- ESLint: ผ่าน
- Vitest: 2 test files / 10 tests ผ่าน
- TypeScript + Vite production build: ผ่าน
- ตรวจ UI ที่ viewport มือถือ 375 px: ผ่าน
- local preview: `http://localhost:5173/`
