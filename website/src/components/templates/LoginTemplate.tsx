import React from 'react';
import { WebLoginSplitCard, type WebLoginSplitCardProps } from '../organisms';

export type LoginTemplateProps = WebLoginSplitCardProps;

export const LoginTemplate: React.FC<LoginTemplateProps> = (props) => (
  <section id="tab-login" aria-label="Đăng nhập KCON">
    <div className="login-stage">
      <div className="login-showcase">
        <WebLoginSplitCard {...props} />
      </div>
    </div>
  </section>
);
