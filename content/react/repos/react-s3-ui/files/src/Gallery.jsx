import { useCallback, useState } from 'react';
import { Button, Dialog, Tab, TabList, TabPanel, Tabs, Toggle } from './index';

export default function Gallery() {
  const [saving, setSaving] = useState(false);
  const [notifications, setNotifications] = useState(true);
  const [open, setOpen] = useState(false);
  const [cardClicks, setCardClicks] = useState(0);
  const close = useCallback(() => setOpen(false), []);

  function handleSave() {
    setSaving(true);
    setTimeout(() => setSaving(false), 50);
  }

  function handleNotifications(next) {
    setNotifications(next);
  }

  return (
    <main>
      <h1>UI kit</h1>

      <section aria-label="Buttons">
        <Button onClick={handleSave} loading={saving}>
          Save
        </Button>
        <Button variant="secondary" disabled>
          Disabled
        </Button>
      </section>

      <section aria-label="Toggle">
        <Toggle label="Notifications" checked={notifications} onChange={handleNotifications} />
        <p>Notifications are {notifications ? 'on' : 'off'}.</p>
      </section>

      <section aria-label="Tabs">
        <Tabs defaultValue="overview">
          <TabList label="Sections">
            <Tab value="overview">Overview</Tab>
            <Tab value="activity">Activity</Tab>
            <Tab value="billing" disabled>
              Billing
            </Tab>
          </TabList>
          <TabPanel value="overview">Everything is fine.</TabPanel>
          <TabPanel value="activity">No recent activity.</TabPanel>
        </Tabs>
      </section>

      {/* Counts every click that reaches this card, to show what bubbles up to it. */}
      <section aria-label="Dialog" onClick={() => setCardClicks(cardClicks + 1)}>
        <Button onClick={() => setOpen(true)}>Open settings</Button>
        <p>Clicks seen by this card: {cardClicks}</p>
        <Dialog open={open} onClose={close} title="Settings">
          <Toggle label="Dark mode" defaultChecked />
          <Button onClick={close}>Done</Button>
        </Dialog>
      </section>
    </main>
  );
}
