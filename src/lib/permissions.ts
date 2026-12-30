export type PengurusRole = "Sekretaris" | "Ketua" | "Bendahara";

export const PERMISSIONS = {
  wargaEdit: (role: PengurusRole) => role === "Sekretaris" || role === "Ketua",
  wargaDelete: (role: PengurusRole) => role === "Sekretaris",
  suratManage: (role: PengurusRole) => role === "Sekretaris" || role === "Ketua",
  suratDelete: (role: PengurusRole) => role === "Sekretaris",
  pengumumanManage: (_role: PengurusRole) => {
    void _role;
    return true;
  },
  notulenManage: (role: PengurusRole) => role === "Sekretaris" || role === "Ketua",
  notulenDelete: (role: PengurusRole) => role === "Sekretaris",
  keuanganManage: (role: PengurusRole) => role === "Bendahara",
  sopChecklistEdit: (role: PengurusRole) => role === "Sekretaris",
  profilEdit: (role: PengurusRole) => role === "Sekretaris" || role === "Ketua",
  passwordResetOther: (role: PengurusRole) => role === "Sekretaris",
  logView: (role: PengurusRole) => role === "Sekretaris",
};
