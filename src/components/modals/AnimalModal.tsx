import { Button, Modal } from 'animal-island-ui';
import type { ReactNode } from 'react';

interface AnimalModalProps {
	open: boolean;
	title: React.ReactNode;
	centerTitle?: boolean;
	onClose: () => void;
	onOk?: () => void;
	okText?: string;
	cancelText?: string;
	width?: number | string;
	footer?: ReactNode | null;
	children: ReactNode;
	className?: string;
}

export function AnimalModal({
	open,
	title,
	centerTitle = false,
	onClose,
	onOk,
	okText = '保存',
	cancelText = '取消',
	width = 480,
	footer,
	children,
	className,
}: AnimalModalProps) {
	const defaultFooter =
		onOk !== undefined ? (
			<>
				<Button type="default" size="small" onClick={onClose}>
					{cancelText}
				</Button>
				<Button type="primary" size="small" onClick={onOk}>
					{okText}
				</Button>
			</>
		) : (
			<Button type="primary" size="small" onClick={onClose}>
				关闭
			</Button>
		);

	return (
		<Modal
			open={open}
			title={title}
			width={width}
			typewriter={false}
			maskClosable
			className={[className, centerTitle && 'htt-modal-title-centered'].filter(Boolean).join(' ')}
			onClose={onClose}
			footer={footer === undefined ? defaultFooter : footer}
		>
			{children}
		</Modal>
	);
}
