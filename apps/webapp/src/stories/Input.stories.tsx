import type { Meta, StoryObj } from '@storybook/react';
import { Input } from '../components/ui/input.js';
import { Label } from '../components/ui/label.js';

const meta: Meta<typeof Input> = {
  title: 'UI/Input',
  component: Input,
  tags: ['autodocs'],
};
export default meta;

type Story = StoryObj<typeof Input>;

export const Basic: Story = {
  render: () => (
    <div className="space-y-2 w-80">
      <Label htmlFor="email">E-Mail</Label>
      <Input id="email" type="email" placeholder="dein@email.de" />
    </div>
  ),
};

export const Disabled: Story = {
  render: () => <Input disabled placeholder="Disabled" />,
};

export const WithValue: Story = {
  render: () => <Input value="Vorhandener Wert" readOnly />,
};
