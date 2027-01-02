'use client';

import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { forwardRef, useId, type ComponentPropsWithoutRef } from 'react';

export const Tabs = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<typeof BaseTabs.Root>>(function Tabs(props, ref) {
  const id = useId();
  return <LayoutGroup id={id}><BaseTabs.Root ref={ref} {...props} /></LayoutGroup>;
});

export const TabsList = BaseTabs.List;
export const TabsContent = BaseTabs.Panel;

export function TabsTrigger({ selected, still, indicatorClass, children, ...props }: ComponentPropsWithoutRef<typeof BaseTabs.Tab> & {
  selected: boolean;
  still?: boolean;
  indicatorClass: string;
}) {
  const reduce = useReducedMotion();
  return (
    <BaseTabs.Tab {...props}>
      {selected && (still || reduce
        ? <span aria-hidden="true" className={indicatorClass} />
        : <motion.span aria-hidden="true" className={indicatorClass} layoutId="wensity-tabs-indicator" transition={{ type: 'spring', duration: 0.16, bounce: 0 }} />)}
      {children}
    </BaseTabs.Tab>
  );
}
