// Level Up Watch Page for Amazfit (Zepp OS 3.0+)
// Displays active daily commitment reminders and lets the user tap to mark complete from the wrist.

import * as hmUI from '@zos/ui';

Page({
  state: {
    reminders: [],
    dateKey: '',
    statusText: 'Memuat pengingat Level Up…',
  },

  build() {
    hmUI.createWidget(hmUI.widget.TEXT, {
      x: 40,
      y: 36,
      w: 380,
      h: 44,
      color: 0xffffff,
      text_size: 28,
      align_h: hmUI.align.CENTER_H,
      text: 'Level Up',
    });

    this.statusWidget = hmUI.createWidget(hmUI.widget.TEXT, {
      x: 32,
      y: 96,
      w: 400,
      h: 120,
      color: 0x94a3b8,
      text_size: 22,
      align_h: hmUI.align.CENTER_H,
      text_style: hmUI.text_style.WRAP,
      text: this.state.statusText,
    });

    this.loadReminders();
  },

  loadReminders() {
    if (typeof this.request !== 'function') {
      this.statusWidget?.setProperty(hmUI.prop.TEXT, 'Buka Zepp App untuk menghubungkan token Level Up.');
      return;
    }
    this.request({ method: 'GET_REMINDERS' })
      .then((res) => {
        if (!res?.ok || !res?.data) {
          this.statusWidget?.setProperty(hmUI.prop.TEXT, res?.error || 'Gagal memuat pengingat.');
          return;
        }
        const reminders = Array.isArray(res.data.reminders) ? res.data.reminders : [];
        this.state.reminders = reminders;
        this.state.dateKey = res.data.dateKey || '';
        const pending = reminders.filter((item) => !item.completedToday);
        if (pending.length === 0) {
          this.statusWidget?.setProperty(hmUI.prop.TEXT, 'Semua komitmen hari ini selesai!');
          return;
        }
        const next = pending[0];
        this.statusWidget?.setProperty(
          hmUI.prop.TEXT,
          `${next.reminderTime} · ${next.title}`
        );
        hmUI.createWidget(hmUI.widget.BUTTON, {
          x: 90,
          y: 250,
          w: 280,
          h: 64,
          radius: 16,
          normal_color: 0x059669,
          press_color: 0x047857,
          text: 'Selesai ✓',
          text_size: 24,
          click_func: () => this.completeReminder(next.id),
        });
      })
      .catch(() => {
        this.statusWidget?.setProperty(hmUI.prop.TEXT, 'Periksa koneksi ponsel.');
      });
  },

  completeReminder(commitmentId) {
    if (typeof this.request !== 'function') return;
    this.request({
      method: 'ACK_REMINDER',
      params: { commitmentId, dateKey: this.state.dateKey },
    }).then(() => {
      this.statusWidget?.setProperty(hmUI.prop.TEXT, 'Tercatat selesai di Level Up ✓');
    });
  },
});
