import preview from './.storybook/preview';

const meta = preview.meta({ render: () => <p>story</p> });

export const Story = meta.story();
