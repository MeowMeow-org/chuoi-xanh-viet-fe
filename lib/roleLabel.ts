const ROLE_LABEL: Record<string, string> = {
  consumer: "Người mua",
  farmer: "Nông hộ",
  cooperative: "Hợp tác xã",
  admin: "Quản trị",
};

const STATUS_LABEL: Record<string, string> = {
  active: "Hoạt động",
  pending: "Chờ xử lý",
  suspended: "Đã khóa",
};

/** Tên vai trò bằng tiếng Việt; giá trị lạ thì giữ nguyên. */
export function roleLabel(role?: string | null): string {
  return role ? (ROLE_LABEL[role] ?? role) : "";
}

export function statusLabel(status?: string | null): string {
  return status ? (STATUS_LABEL[status] ?? status) : "";
}
