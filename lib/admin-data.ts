import { prisma } from "@/lib/prisma";

export const ADMIN_LEAD_STATUSES = ["NEW", "CONTACTED", "QUALIFIED", "CLOSED"] as const;
export type AdminLeadStatus = (typeof ADMIN_LEAD_STATUSES)[number];

export type AdminLeadRequest = {
  id: string;
  name: string;
  phone: string;
  city: string;
  material: string;
  quantity: number;
  unit: string;
  consent: boolean;
  status: AdminLeadStatus;
  notes: string | null;
  createdAt: string;
};

const adminLeadSelect = {
  id: true,
  name: true,
  phone: true,
  city: true,
  material: true,
  quantity: true,
  unit: true,
  consent: true,
  status: true,
  notes: true,
  createdAt: true,
};

function serializeAdminLead(lead: {
  id: bigint;
  name: string;
  phone: string;
  city: string;
  material: string;
  quantity: { toNumber(): number };
  unit: string;
  consent: boolean;
  status: AdminLeadStatus;
  notes: string | null;
  createdAt: Date;
}): AdminLeadRequest {
  return {
    id: lead.id.toString(),
    name: lead.name,
    phone: lead.phone,
    city: lead.city,
    material: lead.material,
    quantity: Number(lead.quantity),
    unit: lead.unit,
    consent: lead.consent,
    status: lead.status,
    notes: lead.notes,
    createdAt: lead.createdAt.toISOString(),
  };
}

export async function getRecentAdminRequests(): Promise<AdminLeadRequest[]> {
  const rows = await prisma.lead.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    select: adminLeadSelect,
  });
  return rows.map(serializeAdminLead);
}

export async function updateAdminRequest(id: bigint, updates: { status?: AdminLeadStatus; notes?: string | null }) {
  const lead = await prisma.lead.update({
    where: { id },
    data: updates,
    select: adminLeadSelect,
  });
  return serializeAdminLead(lead);
}
