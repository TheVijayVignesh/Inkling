import { fireEvent, render, screen } from '@testing-library/react';
import { Tab, TabList, TabPanel, Tabs } from '../src';
import { describe, expect, it } from './harness';

const renderTabs = (props) =>
  render(
    <Tabs defaultValue="one" {...props}>
      <TabList label="Demo">
        <Tab value="one">One</Tab>
        <Tab value="two">Two</Tab>
        <Tab value="three" disabled>
          Three
        </Tab>
      </TabList>
      <TabPanel value="one">First panel</TabPanel>
      <TabPanel value="two">Second panel</TabPanel>
    </Tabs>,
  );

describe('Tabs', () => {
  it('shows the panel of the default tab', () => {
    renderTabs();
    expect(screen.getByRole('tabpanel').textContent).toBe('First panel');
  });

  it('changes the panel when a tab is clicked', () => {
    renderTabs();
    fireEvent.click(screen.getByRole('tab', { name: 'Two' }));
    expect(screen.getByRole('tabpanel').textContent).toBe('Second panel');
  });

  it('moves with the arrow keys and skips disabled tabs', () => {
    renderTabs();
    screen.getByRole('tab', { name: 'Two' }).focus();
    fireEvent.keyDown(screen.getByRole('tablist'), { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: 'One' }).getAttribute('aria-selected')).toBe('true');
  });
});
