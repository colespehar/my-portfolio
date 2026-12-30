import React from "react";
import { Container, Row, Col } from "react-bootstrap";

export default function About() {
  return (
    <section id="about" className="py-5">
      <Container>
        {/* About Section */}
        <div data-aos="fade-up">
          <h2 className="fw-bold mb-4">About</h2>
          <p className="lead mb-3">
            I build tools that make complicated data easy to use. In wealth
            management, that has meant a dashboard that brings advisors’
            onboarding, rankings and performance into one place, a retirement
            calculator, and the AWS pipeline that checks trade data before it
            reaches them.
          </p>
          <p className="lead mb-3">
            On my own time, I build things I’m curious about: an AI interviewer
            that runs practice job interviews out loud and a tracker that reads
            Call of Duty minimaps. For our engineering capstone, my team built a
            cocktail app that won first place.
          </p>
          <p className="lead mb-4">
            Whatever I’m building, the goal is the same: the complicated part
            stays behind the scenes, and the person using it just gets their
            answer.
          </p>
        </div>

        {/* Toolkit & Skills */}
        <div data-aos="fade-up" className="toolkit-section">
          <h3 className="fw-bold mb-4 text-primary">Toolkit & Skills</h3>

          <Row className="gy-4 gx-md-5">
            {/* Column 1 */}
            <Col md={6}>
              <h4 className="mb-2">
                Languages & Frameworks
              </h4>
              <p className="text-body-secondary mb-4">
                React, Next.js, TypeScript, JavaScript, Node.js, Python, C#, C, C++, Java, Flask
              </p>

              <h4 className="mb-2">
                Cloud & Data Infrastructure
              </h4>
              <p className="text-body-secondary mb-4">
                Supabase, AWS Glue, Lambda, S3, CloudWatch, Athena,
                SQL (MySQL, Redshift),
                NoSQL (MongoDB, Firebase), ETL Pipelines, Data Visualization
              </p>
            </Col>

            {/* Column 2 */}
            <Col md={6}>
              <h4 className="mb-2">
                Development Tools
              </h4>
              <p className="text-body-secondary mb-4">
                Git / GitHub, Docker, CI/CD Automation, Postman,
                Figma, Firebase, VS Code
              </p>

              <h4 className="mb-2">
                Front End & UI Design
              </h4>
              <p className="text-body-secondary mb-4">
                AODA / WCAG accessibility, HTML, Bootstrap, Tailwind CSS,
                Adobe Creative Cloud, Responsive Design, Performance Tuning
              </p>
            </Col>
          </Row>
        </div>
      </Container>
    </section>
  );
}