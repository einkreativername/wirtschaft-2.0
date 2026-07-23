import type { Meta, StoryObj } from '@storybook/react';
import { Badge } from '../components/ui/badge.js';

const meta: Meta<typeof Badge> = {
  title: 'UI/Badge',
  component: Badge,
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['default', 'secondary', 'outline', 'success', 'warning'],
    },
  },
};
export default meta;

type Story = StoryObj<typeof Badge>;

export const Default: Story = { args: { children: 'CONSUMER' } };
export const Secondary: Story = { args: { variant: 'secondary', children: 'GEMUESE' } };
export const Success: Story = { args: { variant: 'success', children: 'Verfügbar' } };
export const Warning: Story = { args: { variant: 'warning', children: 'Bald ausverkauft' } };
export const Outline: Story = { args: { variant: 'outline', children: 'Entwurf' } };
