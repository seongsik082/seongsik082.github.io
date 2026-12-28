---
layout: default
title: Home
---

{% assign career = site.data.portfolio.career %}

<section class="home-hero">
  <div class="home-hero-inner">
    <p class="eyebrow">PRODUCT ENGINEER · AI-ASSISTED DEVELOPMENT</p>
    <h1>문제를 정의하고, 기술로 해결하는 Product Engineer 김성식입니다.</h1>
    <p class="home-hero-summary">
      사용자와 업무의 문제를 이해하고 요구사항 분석부터 설계·개발·검증·운영까지 연결합니다.
      백엔드 실무 경험을 바탕으로 풀스택 개발과 AI를 활용해 제품의 완성도를 높입니다.
    </p>
    <div class="hero-actions">
      <a href="{{ site.author.resume_url }}">이력서 보기</a>
      <a href="{{ '/projects/' | relative_url }}">프로젝트 보기</a>
      <a href="https://github.com/{{ site.author.github }}">GitHub</a>
    </div>
  </div>
</section>

<section class="home-stats" aria-label="요약">
  <div class="stat-card">
    <strong>{{ career.duration }}</strong>
    <span>Java/Spring Boot 기반 이전 실무 경력</span>
  </div>
  <div class="stat-card">
    <strong>{{ site.data.portfolio.highlights.size }}건</strong>
    <span>문제 · 접근 · 결과로 정리한 실무 개선 사례</span>
  </div>
  <div class="stat-card">
    <strong>{{ site.posts.size }}편</strong>
    <span>기술 개념과 운영 문제를 정리한 글</span>
  </div>
</section>

<section class="home-section">
  <p class="section-kicker">Technical Experience</p>
  <div class="section-head compact">
    <h2>실무에서 해결한 문제</h2>
    <a class="text-link" href="{{ '/projects/' | relative_url }}">자세히 보기</a>
  </div>

  <div class="focus-list">
    {% for item in site.data.portfolio.highlights %}
      <article>
        <p class="section-label">{{ item.label }}</p>
        <h3>{{ item.title }}</h3>
        <p>{{ item.summary }}</p>
        <p class="card-stack">{{ item.stack }}</p>
      </article>
    {% endfor %}
  </div>
</section>

<section class="home-section">
  <p class="section-kicker">How I Work</p>
  <div class="section-head compact">
    <h2>문제에서 제품까지, 일하는 방식</h2>
    <a class="text-link" href="{{ '/about/' | relative_url }}#how-i-work">자세히 보기</a>
  </div>
  <div class="focus-list">
    {% for step in site.data.portfolio.working_method %}
      <article>
        <p class="section-label">{{ step.label }}</p>
        <h3>{{ step.title }}</h3>
        <p>{{ step.summary }}</p>
      </article>
    {% endfor %}
  </div>
</section>

<section class="home-section">
  <p class="section-kicker">Projects</p>
  <div class="section-head compact">
    <h2>직접 만들어 가는 제품</h2>
    <a class="text-link" href="{{ '/projects/' | relative_url }}#side-projects">프로젝트 보기</a>
  </div>
  <div class="focus-list">
    {% for project in site.data.portfolio.projects limit:2 %}
      <article>
        <p class="section-label">{{ project.label }}</p>
        <h3>{{ project.title }}</h3>
        <p>{{ project.summary }}</p>
        <p class="card-stack">{{ project.stack }}</p>
      </article>
    {% endfor %}
  </div>
</section>

<section class="home-section">
  <p class="section-kicker">Skills</p>
  <div class="section-head compact">
    <h2>기술 스택</h2>
  </div>

  <dl class="skill-list">
    {% for group in site.data.portfolio.skills %}
      <div>
        <dt>{{ group.level }}</dt>
        <dd>
          {% for item in group.items %}<span>{{ item }}</span>{% endfor %}
        </dd>
      </div>
    {% endfor %}
  </dl>
</section>

<section class="home-section">
  <p class="section-kicker">Writing</p>
  <div class="section-head compact">
    <h2>최근 작성한 글</h2>
    <a class="text-link" href="{{ '/posts/' | relative_url }}">전체 글 보기</a>
  </div>

  <div class="post-list featured-posts">
    {% for post in site.posts limit: 5 %}
      <article class="post-row">
        <a href="{{ post.url | relative_url }}">
          <div class="post-row-body">
            <div class="post-category">
              {% for tag in post.tags limit: 2 %}
                <span>{{ tag }}</span>
              {% endfor %}
            </div>
            <h3>{{ post.title }}</h3>
            <p>{{ post.excerpt | strip_html | truncate: 135 }}</p>
            <time datetime="{{ post.date | date_to_xmlschema }}">{{ post.date | date: "%Y.%m.%d" }}</time>
          </div>
        </a>
      </article>
    {% endfor %}
  </div>
</section>

<section class="contact-cta">
  <div>
    <p class="section-kicker">Contact</p>
    <h2>제품과 기술에 대한 이야기를 나눠요.</h2>
    <p>프로젝트와 문제 해결 경험, 협업에 관한 이야기를 환영합니다.</p>
  </div>
  <div class="hero-actions">
    <a href="mailto:{{ site.author.email }}">이메일 보내기</a>
    <a href="{{ site.author.resume_url }}">이력서 보기</a>
    <a href="{{ site.author.portfolio_url }}">별도 포트폴리오</a>
  </div>
</section>
